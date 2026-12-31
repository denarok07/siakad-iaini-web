import { useEffect, useState, useMemo } from 'react';
import {
  LogOut, Calendar, BookOpen, UserCheck, FileText, ClipboardCheck, Award,
  Shield, KeyRound, Search, Layers, QrCode, Users, Menu, X, Clock, Sparkles, ChevronRight
} from 'lucide-react';
import { apiFetch } from './api';
import LobiPublik from './components/LobiPublik';
import LogoIaini from './components/LogoIaini';
import PanelMahasiswa from './components/PanelMahasiswa';
import PanelDosen from './components/PanelDosen';
import PanelTu from './components/PanelTu';
import PanelOrmawa from './components/PanelOrmawa';

function getMenusForUser(user) {
  if (!user) return [];
  if (user.kelompok === 'MAHASISWA') {
    return [
      { id: 'biodata', label: 'Biodata Mahasiswa', icon: UserCheck },
      { id: 'krs', label: 'KRS Paket Wajib', icon: Layers },
      { id: 'khs', label: 'KHS & Transkrip', icon: BookOpen },
      { id: 'kehadiran', label: 'Presensi & Poin', icon: ClipboardCheck },
      { id: 'jadwal', label: 'Jadwal Kuliah S1', icon: Calendar },
      { id: 'keamanan', label: 'Akun & Ganti PIN', icon: KeyRound }
    ];
  }
  if (user.kelompok === 'DOSEN') {
    return [
      { id: 'profil_dosen', label: 'Biodata & Foto Dosen', icon: UserCheck },
      { id: 'bap', label: 'Jurnal BAP & Presensi', icon: ClipboardCheck },
      { id: 'nilai', label: 'Input Nilai Kelas', icon: BookOpen },
      { id: 'pa_arsip', label: 'Bimbingan PA & RPS', icon: FileText },
      { id: 'jadwal', label: 'Jadwal Kuliah S1', icon: Calendar },
      { id: 'keamanan', label: 'Akun & Ganti PIN', icon: KeyRound }
    ];
  }
  if (user.kelompok === 'ORMAWA') {
    return [
      { id: 'ormawa_dash', label: 'Ringkasan & Profil SK', icon: Layers },
      { id: 'ormawa_proker', label: 'Proker, Proposal & LPJ', icon: Calendar },
      { id: 'ormawa_anggota', label: 'Pengurus & Anggota', icon: Users },
      { id: 'ormawa_kas', label: 'Buku Kas & Dana', icon: BookOpen },
      { id: 'ormawa_arsip', label: 'Arsip & Inventaris', icon: FileText },
      { id: 'ormawa_sertifikat', label: 'E-Sertifikat (Tanpa Kop)', icon: Award },
      { id: 'jadwal', label: 'Jadwal Ruang / Kuliah', icon: Calendar },
      { id: 'keamanan', label: 'Akun & Ganti PIN', icon: KeyRound }
    ];
  }

  const c = user.caps || {};
  const list = [];
  if (c.canAkademik || c.canAudit) list.push({ id: 'master', label: 'Master & Akademik S1', icon: Layers });
  if (c.canNilai || c.canAkademik) list.push({ id: 'khs_nilai_tu', label: 'KHS 1-Klik & Kunci Nilai', icon: BookOpen });
  if (c.canAbsensi) list.push({ id: 'absensi_tu', label: 'Copas Absensi Pagi/Siang', icon: ClipboardCheck });
  if (c.canSurat || c.canAudit) list.push({ id: 'surat', label: 'Arsip Surat 26 Unit', icon: FileText });
  if (c.canAkademik || c.canSurat || c.canAudit) list.push({ id: 'generator_tu', label: 'Generator SKMA & Sidang', icon: FileText });
  if (c.canKemahasiswaan || c.canVerifikasiOrmawa || c.canAudit) list.push({ id: 'kemahasiswaan_tu', label: 'Kemahasiswaan & ORMAWA', icon: Award });
  if (c.canQrTtd) list.push({ id: 'qr_ttd', label: 'QR TTD Kaprodi', icon: QrCode });
  if (c.canCms || c.canAudit) list.push({ id: 'cms_audit', label: c.canAudit ? 'CMS Publik & Audit' : 'CMS & Pesan Publik', icon: Shield });
  if (c.canResetPin) list.push({ id: 'reset_pin', label: 'Kelola Akun & Reset PIN', icon: Users });
  list.push({ id: 'jadwal', label: 'Jadwal Kuliah S1', icon: Calendar });
  list.push({ id: 'keamanan', label: 'Akun & Ganti PIN', icon: KeyRound });
  return list;
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('siakad_token') || '');
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(Boolean(token));
  const [activeMenu, setActiveMenu] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const [jadwal, setJadwal] = useState([]);
  const [periode, setPeriode] = useState('2026/2027');
  const [prodi, setProdi] = useState('');
  const [qJadwal, setQJadwal] = useState('');

  const [pinForm, setPinForm] = useState({ pin_lama: '', pin_baru: '' });
  const [pinMsg, setPinMsg] = useState('');

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!token) {
      return;
    }
    apiFetch('/api/me', { token })
      .then((r) => {
        setUser(r.user);
        const menus = getMenusForUser(r.user);
        setActiveMenu(menus[0]?.id || 'jadwal');
      })
      .catch(() => {
        localStorage.removeItem('siakad_token');
        setToken('');
        setUser(null);
      })
      .finally(() => setBooting(false));
  }, [token]);

  const handleLoginSuccess = (newToken, newUser) => {
    localStorage.setItem('siakad_token', newToken);
    setToken(newToken);
    setUser(newUser);
    const menus = getMenusForUser(newUser);
    setActiveMenu(menus[0]?.id || 'jadwal');
  };

  const handleLogout = () => {
    localStorage.removeItem('siakad_token');
    setToken('');
    setUser(null);
  };

  useEffect(() => {
    if (!user || activeMenu !== 'jadwal') return;
    const params = new URLSearchParams();
    if (periode) params.set('periode', periode);
    if (prodi) params.set('prodi', prodi);
    apiFetch(`/api/jadwal?${params.toString()}`, { token })
      .then((r) => setJadwal(r.items || []))
      .catch(() => {});
  }, [user, activeMenu, periode, prodi, token]);

  const filteredJadwal = useMemo(() => {
    const q = qJadwal.trim().toLowerCase();
    if (!q) return jadwal;
    return jadwal.filter((j) =>
      [j.kelas, j.kode_mk, j.nama_mk, j.nama_dosen, j.hari, j.ruang]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [jadwal, qJadwal]);

  const submitGantiPin = async (e) => {
    e.preventDefault();
    setPinMsg('');
    try {
      const r = await apiFetch('/api/auth/ganti-pin', { token, method: 'POST', body: pinForm });
      setPinMsg(r.message);
      setPinForm({ pin_lama: '', pin_baru: '' });
    } catch (err) {
      setPinMsg(err.message);
    }
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#F2F6F5] flex flex-col items-center justify-center gap-3 text-[#00483A]">
        <div className="w-14 h-14 rounded-full bg-white p-2 shadow-lg animate-pulse flex items-center justify-center">
          <LogoIaini className="w-10 h-10" />
        </div>
        <div className="text-sm font-bold tracking-wide">Memuat SIAKAD IAINI S1...</div>
      </div>
    );
  }

  if (!user) {
    return <LobiPublik onLoginSuccess={handleLoginSuccess} />;
  }

  const menus = getMenusForUser(user);
  const currentMenuObj = menus.find((m) => m.id === activeMenu) || menus[0];
  const initials = String(user.nama || user.username || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('');

  const jamStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const tglStr = now.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  const SidebarContent = (
    <div className="relative flex flex-col justify-between h-full overflow-hidden">
      <img
        src="/assets/logo-iaini.png"
        alt=""
        aria-hidden="true"
        onError={(e) => { e.currentTarget.style.display = 'none'; }}
        className="pointer-events-none select-none absolute -right-12 -bottom-10 w-48 h-48 object-contain opacity-[0.06] grayscale brightness-200"
      />

      <div className="relative z-10 flex flex-col min-h-0 flex-1">
        {/* Brand Sidebar: SIAKAD IAINI */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-white p-1 shadow-[0_0_16px_rgba(245,196,0,0.28)] ring-2 ring-[#F5C400]/50 flex items-center justify-center shrink-0">
              <LogoIaini className="w-8 h-8" fallbackClassName="w-6 h-6 text-[#00483A]" />
            </div>
            <div className="min-w-0">
              <div className="font-black text-sm tracking-wider text-white truncate">SIAKAD IAINI</div>
              <div className="text-[10.5px] font-bold text-[#F5C400] truncate">
                {user.subPeran || user.kelompok}
              </div>
            </div>
          </div>
          <button onClick={() => setMobileNavOpen(false)} className="md:hidden text-emerald-200 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Daftar Menu Navigasi */}
        <div className="px-3 pt-3 pb-1 text-[10px] font-bold tracking-widest uppercase text-emerald-300/60">
          Ruang Kerja {user.kelompok}
        </div>
        <nav className="px-3 pb-4 space-y-1 overflow-y-auto flex-1">
          {menus.map((m) => {
            const active = activeMenu === m.id;
            return (
              <button
                key={m.id}
                onClick={() => { setActiveMenu(m.id); setMobileNavOpen(false); }}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#F5C400] to-amber-300 text-[#00342A] font-extrabold shadow-md shadow-black/20'
                    : 'text-emerald-100/90 hover:bg-white/[0.08] hover:text-white font-semibold'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <m.icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{m.label}</span>
                </span>
                {active && <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Profil Pengguna */}
      <div className="relative z-10 p-3.5 m-3 rounded-2xl bg-white/[0.07] border border-white/10 backdrop-blur-md space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#F5C400] to-emerald-300 text-[#00342A] font-black text-xs flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0 text-xs leading-tight">
            <div className="font-bold text-white truncate">{user.nama || user.username}</div>
            <div className="text-[11px] text-emerald-200 font-mono truncate">{user.username}</div>
            <div className="text-[10px] text-[#F5C400]">Scope: {user.prodiScope || 'ALL'}</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-red-600 text-white py-2 rounded-xl text-xs font-bold transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Keluar Sesi
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#EEF4F2] flex text-slate-800">
      {/* Sidebar Desktop */}
      <aside
        className="hidden md:flex md:w-64 lg:w-[272px] bg-gradient-to-b from-[#004638] via-[#003A2E] to-[#002820] text-white flex-col shrink-0 sticky top-0 h-screen shadow-xl print:hidden"
        style={{
          backgroundColor: '#004235',
          backgroundImage:
            'radial-gradient(circle at 20% 10%, rgba(52,211,153,0.15) 0%, transparent 40%), linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(180deg, #004638 0%, #00382D 55%, #00261F 100%)',
          backgroundSize: 'auto, 26px 26px, 26px 26px, 100% 100%'
        }}
      >
        {SidebarContent}
      </aside>

      {/* Drawer Sidebar Mobile */}
      {mobileNavOpen && (
        <div onClick={() => setMobileNavOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 md:hidden print:hidden">
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[85vw] h-full bg-gradient-to-b from-[#004638] to-[#002820] text-white shadow-2xl"
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* AREA KONTEN UTAMA */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Sticky Glass Topbar Futuristik */}
        <header className="sticky top-0 z-20 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 px-4 md:px-7 py-3 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">
                <span>SIAKAD IAINI</span>
                <span className="text-slate-300">/</span>
                <span>{user.subPeran || user.kelompok}</span>
              </div>
              <h1 className="text-sm md:text-base font-black text-slate-900 truncate">
                {currentMenuObj?.label || 'Dashboard'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold text-[#00483A]">
              <Clock className="w-3.5 h-3.5 text-emerald-700" />
              <span>{tglStr} &bull; {jamStr} WIB</span>
            </div>
            <button
              onClick={() => setActiveMenu('keamanan')}
              title="Akun & Ganti PIN"
              className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 border border-slate-200 transition cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#005B4B] to-emerald-500 text-white text-[11px] font-black flex items-center justify-center">
                {initials}
              </span>
              <span className="hidden lg:inline text-xs font-bold text-slate-700 max-w-[140px] truncate">
                {user.nama || user.username}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-7 space-y-5 dashboard-stage">
          {/* Welcome Strip Ringkas Futuristik */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#004B3C] via-[#006350] to-[#0B7A64] text-white px-5 py-4 shadow-md shadow-[#004B3C]/10 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="relative z-10 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-full bg-white/95 p-1 shadow flex items-center justify-center shrink-0">
                <LogoIaini className="w-8 h-8" fallbackClassName="w-6 h-6 text-[#004B3C]" />
              </div>
              <div>
                <div className="text-[11px] text-amber-300 font-bold flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Portal Akademik S1 Terpadu
                </div>
                <div className="text-sm md:text-base font-extrabold">
                  Ahlan wa Sahlan, {user.nama || user.username}
                </div>
              </div>
            </div>
            <div className="relative z-10 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20 font-bold">
                ID: {user.username}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#F5C400] text-[#00342A] font-extrabold">
                Scope: {user.prodiScope || 'ALL'}
              </span>
            </div>
          </div>

          {user.kelompok === 'MAHASISWA' && <PanelMahasiswa token={token} user={user} subTab={activeMenu} />}
          {user.kelompok === 'DOSEN' && <PanelDosen token={token} user={user} subTab={activeMenu} />}
          {user.kelompok === 'TU' && <PanelTu token={token} user={user} subTab={activeMenu} />}
          {user.kelompok === 'ORMAWA' && <PanelOrmawa token={token} subTab={activeMenu} />}

          {activeMenu === 'jadwal' && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Jadwal Perkuliahan S1 IAINI</h2>
                  <p className="text-xs text-slate-500">Menampilkan {filteredJadwal.length} kelas terjadwal (5 Prodi S1)</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input value={periode} onChange={(e) => setPeriode(e.target.value)} placeholder="Periode" className="border border-slate-300 rounded-xl px-3 py-1.5 text-xs w-28" />
                  <select value={prodi} onChange={(e) => setProdi(e.target.value)} className="border border-slate-300 rounded-xl px-3 py-1.5 text-xs bg-white">
                    <option value="">Semua Prodi S1</option>
                    <option value="HKI">HKI</option>
                    <option value="MPI">MPI</option>
                    <option value="PBA">PBA</option>
                    <option value="IHA">IHA / ILHA</option>
                    <option value="IAT">IAT</option>
                  </select>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                    <input value={qJadwal} onChange={(e) => setQJadwal(e.target.value)} placeholder="Cari MK / Dosen / Kelas..." className="border border-slate-300 rounded-xl pl-8 pr-3 py-1.5 text-xs w-48" />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-slate-100 border-y border-slate-200">
                      <th className="p-2.5">Kelas</th>
                      <th className="p-2.5">Kode MK</th>
                      <th className="p-2.5">Mata Kuliah</th>
                      <th className="p-2.5 text-center">SKS</th>
                      <th className="p-2.5">Dosen Pengampu</th>
                      <th className="p-2.5">Hari &amp; Waktu</th>
                      <th className="p-2.5">Ruang</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredJadwal.map((j) => (
                      <tr key={j.id_jadwal || `${j.kelas}-${j.kode_mk}`} className="hover:bg-emerald-50/50 transition">
                        <td className="p-2.5 font-bold text-[#005B4B]">{j.kelas}</td>
                        <td className="p-2.5 font-mono">{j.kode_mk}</td>
                        <td className="p-2.5 font-semibold">{j.nama_mk}</td>
                        <td className="p-2.5 text-center">{j.sks}</td>
                        <td className="p-2.5">{j.nama_dosen || j.kode_dosen || '-'}</td>
                        <td className="p-2.5">{j.hari || '-'} {j.jam_mulai ? `(${j.jam_mulai}-${j.jam_selesai || ''})` : ''}</td>
                        <td className="p-2.5">{j.ruang || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeMenu === 'keamanan' && (
            <div className="max-w-lg bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold">Keamanan Sesi &amp; Ganti PIN</h2>
              <div className="text-xs space-y-1 bg-emerald-50/60 p-4 rounded-xl border border-emerald-200/70">
                <div><b>Nama:</b> {user.nama}</div>
                <div><b>Username:</b> {user.username}</div>
                <div><b>Kelompok / Sub-Peran:</b> {user.kelompok} / {user.subPeran || user.peran || '-'}</div>
                <div><b>Unit / Prodi Scope:</b> {user.unit || '-'} / {user.prodiScope || 'ALL'}</div>
              </div>

              <form onSubmit={submitGantiPin} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">PIN Saat Ini</label>
                  <input type="password" required value={pinForm.pin_lama} onChange={(e) => setPinForm({ ...pinForm, pin_lama: e.target.value })} className="w-full border border-slate-300 rounded-xl p-2.5" />
                </div>
                <div>
                  <label className="block font-bold mb-1">PIN Baru (Minimal 6 karakter)</label>
                  <input type="password" required value={pinForm.pin_baru} onChange={(e) => setPinForm({ ...pinForm, pin_baru: e.target.value })} className="w-full border border-slate-300 rounded-xl p-2.5" />
                </div>
                {pinMsg && <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 font-semibold">{pinMsg}</div>}
                <button type="submit" className="bg-gradient-to-r from-[#005B4B] to-[#007862] hover:from-[#004A3D] hover:to-[#006351] text-white font-bold px-5 py-2.5 rounded-xl cursor-pointer shadow-sm">
                  Simpan PIN Baru
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
