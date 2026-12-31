import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar, Download, Building2, ChevronRight, ChevronDown, Eye, EyeOff,
  Pencil, KeyRound, HelpCircle, RefreshCw, Send, Search, ExternalLink,
  Image as ImageIcon, Newspaper, X, LogIn, ShieldCheck
} from 'lucide-react';
import { apiFetch } from '../api';
import LogoIaini from './LogoIaini';

function buatSoalKeamanan() {
  const op = Math.random() > 0.5 ? '+' : '-';
  if (op === '+') {
    const a = Math.floor(Math.random() * 45) + 12;
    const b = Math.floor(Math.random() * 35) + 8;
    return { teks: `Hitung ${a} + ${b}?`, hasil: a + b };
  }
  const a = Math.floor(Math.random() * 50) + 40;
  const b = Math.floor(Math.random() * 30) + 9;
  return { teks: `Hitung ${a} - ${b}?`, hasil: a - b };
}

export default function LobiPublik({ onLoginSuccess }) {
  const [beranda, setBeranda] = useState(null);
  const [jadwalPublik, setJadwalPublik] = useState([]);
  const [activeTab, setActiveTab] = useState(() => {
    const tab = new URLSearchParams(window.location.search).get('tab')?.toLowerCase();
    return ['info', 'unduh', 'profil'].includes(tab) ? tab : 'beranda';
}); // beranda | profil | info | unduh
  const [zoomImg, setZoomImg] = useState(null);
  const [showBantuan, setShowBantuan] = useState(false);

  // Filter Publik
  const [qUnduh, setQUnduh] = useState('');
  const [filterProdiJdw, setFilterProdiJdw] = useState('');
  const [filterSesiJdw, setFilterSesiJdw] = useState('ALL');

  // Form Login Split-Screen + Combobox
  const [kelompok, setKelompok] = useState(() => {
    const tab = new URLSearchParams(window.location.search).get('tab')?.toLowerCase();
    const kelompokAwal = {
        login_mhs: 'MAHASISWA',
        login_dsn: 'DOSEN',
        login_tu: 'TU',
        login_ormawa: 'ORMAWA'
    };
    return kelompokAwal[tab] || 'MAHASISWA';
});
  const [identifier, setIdentifier] = useState('');
  const [opsiCache, setOpsiCache] = useState({});
  const [opsiLoading, setOpsiLoading] = useState(false);
  const [opsiErr, setOpsiErr] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeOptionIndex, setActiveOptionIndex] = useState(0);
  const comboRef = useRef(null);

  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [captcha, setCaptcha] = useState(() => buatSoalKeamanan());
  const [jawabanCaptcha, setJawabanCaptcha] = useState('');
  const [authErr, setAuthErr] = useState('');
  const [loading, setLoading] = useState(false);

  // Pesan Publik
  const [pesan, setPesan] = useState({ nama_pengirim: '', kontak: '', isi_pesan: '' });
  const [pesanInfo, setPesanInfo] = useState('');

  useEffect(() => {
    apiFetch('/api/publik/beranda').then(setBeranda).catch(() => {});
  }, []);

  useEffect(() => {
    const onDocClick = (event) => {
      if (comboRef.current && !comboRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const loadOpsiKelompok = (grp, force = false) => {
    if (!force && Array.isArray(opsiCache[grp]) && opsiCache[grp].length > 0) return;
    setOpsiLoading(true);
    setOpsiErr('');
    apiFetch(`/api/publik/login-opsi?kelompok=${encodeURIComponent(grp)}`)
      .then((response) => {
        setOpsiCache((previous) => ({ ...previous, [grp]: response.items || [] }));
      })
      .catch(() => {
        setOpsiErr('Gagal memuat daftar akun. Periksa koneksi API, lalu coba muat ulang.');
      })
      .finally(() => setOpsiLoading(false));
  };

  const opsiFiltered = useMemo(() => {
    const list = opsiCache[kelompok] || [];
    const query = identifier.trim().toLocaleLowerCase('id-ID');
    if (!query) return list;
    return list.filter((option) =>
      [option.value, option.nama, option.sub]
        .some((value) => String(value || '').toLocaleLowerCase('id-ID').includes(query))
    );
  }, [opsiCache, kelompok, identifier]);

  useEffect(() => {
    if (activeTab !== 'info') return;
    const qs = filterProdiJdw ? `?prodi=${encodeURIComponent(filterProdiJdw)}` : '';
    apiFetch(`/api/publik/jadwal${qs}`).then((r) => setJadwalPublik(r.items || [])).catch(() => {});
  }, [activeTab, filterProdiJdw]);

  const mediaByKat = useMemo(() => {
    const list = beranda?.media || [];
    const by = (k) => list.filter((m) => String(m.kategori || '').toUpperCase().includes(k));
    return {
      pengumuman: list.filter((m) => ['PENGUMUMAN', 'POSTER', 'BERITA', 'INFO'].some((k) => String(m.kategori || '').toUpperCase().includes(k))),
      kalender: by('KALENDER'),
      galeri: by('GALERI'),
      unduhan: by('UNDUH')
    };
  }, [beranda]);

  const katalogUnduh = useMemo(() => {
    const base = mediaByKat.unduhan.length > 0
      ? mediaByKat.unduhan
      : [
          { id_media: 'd1', kategori: 'Pedoman', tanggal_label: '2026/2027', judul: "Buku Saku Akademik & Ma'had S1 IAINI", deskripsi: 'Panduan KRS Paket Wajib, KHS, & Tata Tertib Mahasiswa.', tautan: 'https://iaini.ac.id/' },
          { id_media: 'd2', kategori: 'Kurikulum', tanggal_label: '2026/2027', judul: 'Kurikulum 5 Prodi S1 (HKI, MPI, PBA, IHA, IAT)', deskripsi: 'Daftar sebaran mata kuliah paket per semester.', tautan: 'https://iaini.ac.id/' }
        ];
    const q = qUnduh.trim().toLowerCase();
    if (!q) return base;
    return base.filter((x) => `${x.judul} ${x.deskripsi} ${x.kategori}`.toLowerCase().includes(q));
  }, [mediaByKat.unduhan, qUnduh]);

  const jadwalFiltered = useMemo(() => {
    return jadwalPublik.filter((j) => {
      if (filterSesiJdw === 'ALL') return true;
      const w = String(j.kelompok_waktu || j.jam_mulai || '').toUpperCase();
      const isSiang = w.includes('SIANG') || w.startsWith('13') || w.startsWith('14') || w.startsWith('15');
      return filterSesiJdw === 'SIANG' ? isSiang : !isSiang;
    });
  }, [jadwalPublik, filterSesiJdw]);

  const resetCaptcha = () => {
    setCaptcha(buatSoalKeamanan());
    setJawabanCaptcha('');
  };

  const submitLogin = async (e) => {
    e.preventDefault();
    setAuthErr('');
    if (String(jawabanCaptcha).trim() !== String(captcha.hasil)) {
      setAuthErr('Jawaban pertanyaan keamanan belum tepat. Silakan hitung kembali.');
      resetCaptcha();
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { kelompok, identifier, pin }
      });
      onLoginSuccess(res.token, res.user);
    } catch (err) {
      setAuthErr(err.message);
      resetCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const kirimPesan = async (e) => {
    e.preventDefault();
    setPesanInfo('');
    try {
      const res = await apiFetch('/api/publik/pesan', { method: 'POST', body: pesan });
      setPesanInfo(res.message);
      setPesan({ nama_pengirim: '', kontak: '', isi_pesan: '' });
    } catch (err) {
      setPesanInfo(err.message);
    }
  };

  // =========================================================================
  // MODE 1: SPLIT-SCREEN LOGIN FUTURISTIK ALA SIAKAD UNJ + IAINI
  // =========================================================================
  if (activeTab === 'beranda') {
    return (
      <div className="min-h-screen flex flex-col md:flex-row bg-[#F2F6F5] text-slate-800">
        {/* PANEL KIRI: HIJAU MA'HAD FUTURISTIK + AURA + WATERMARK */}
        <aside
          className="relative w-full md:w-[300px] lg:w-[355px] xl:w-[395px] shrink-0 bg-gradient-to-b from-[#004A3B] via-[#003E31] to-[#002D24] text-white flex flex-col justify-between p-5 md:p-6 lg:p-8 overflow-hidden"
          style={{
            backgroundColor: '#004436',
            backgroundImage:
              'radial-gradient(circle at 18% 15%, rgba(52,211,153,0.18) 0%, transparent 45%), radial-gradient(circle at 90% 85%, rgba(245,196,0,0.14) 0%, transparent 45%), linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(180deg, #004A3B 0%, #003B2F 55%, #002820 100%)',
            backgroundSize: 'auto, auto, 28px 28px, 28px 28px, 100% 100%'
          }}
        >
          {/* Watermark Logo Halus Sudut Kanan Bawah */}
          <img
            src="/assets/logo-iaini.png"
            alt=""
            aria-hidden="true"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
            className="hidden md:block pointer-events-none select-none absolute -right-10 -bottom-10 w-56 h-56 object-contain opacity-[0.09] grayscale brightness-200"
          />

          {/* Brand Kiri Atas: SIAKAD IAINI */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-white p-1.5 shadow-[0_0_20px_rgba(245,196,0,0.28)] ring-2 ring-[#F5C400]/50 flex items-center justify-center shrink-0">
                <LogoIaini className="w-8 h-8" fallbackClassName="w-6 h-6 text-[#00483A]" />
              </div>
              <div className="leading-tight">
                <div className="font-black text-base lg:text-[17px] tracking-wider text-white">SIAKAD IAINI</div>
                <div className="text-[10.5px] font-medium text-[#F5C400]">Berilmu Amaliah &bull; Beramal Ilmiah</div>
              </div>
            </div>
            <span className="md:hidden inline-flex items-center gap-1.5 text-[10px] font-bold bg-emerald-400/15 border border-emerald-300/25 px-2.5 py-1 rounded-full text-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" /> S1 Aktif
            </span>
          </div>

          {/* Pintasan Ringkas Khusus Layar HP (< 768px) */}
          <div className="relative z-10 mt-4 grid grid-cols-3 gap-2 md:hidden">
            <button onClick={() => setActiveTab('info')} className="flex flex-col items-center gap-1 p-2.5 rounded-xl bg-white/10 border border-white/15 text-[11px] font-bold">
              <Calendar className="w-4 h-4 text-[#F5C400]" /> Info
            </button>
            <button onClick={() => setActiveTab('unduh')} className="flex flex-col items-center gap-1 p-2.5 rounded-xl bg-white/10 border border-white/15 text-[11px] font-bold">
              <Download className="w-4 h-4 text-[#F5C400]" /> Unduh
            </button>
            <button onClick={() => setActiveTab('profil')} className="flex flex-col items-center gap-1 p-2.5 rounded-xl bg-white/10 border border-white/15 text-[11px] font-bold">
              <Building2 className="w-4 h-4 text-[#F5C400]" /> Profil
            </button>
          </div>

          {/* Judul & Kartu Pintasan Kaca (Half-Screen & Desktop) */}
          <div className="relative z-10 hidden md:block space-y-5 my-auto py-4">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-wider text-emerald-200 bg-white/[0.08] border border-white/15 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Portal Terpadu S1 &bull; Kampus Ma&apos;had</span>
              </div>
              <div className="w-9 h-1 rounded-full bg-gradient-to-r from-[#F5C400] to-emerald-300" />
              <h1 className="text-2xl lg:text-3xl font-black leading-[1.14] tracking-tight">
                <span className="block text-white">Sistem Informasi</span>
                <span className="block bg-gradient-to-r from-[#F5C400] via-amber-200 to-[#F5C400] bg-clip-text text-transparent">
                  Akademik
                </span>
              </h1>
              <p className="text-[11.5px] lg:text-xs text-emerald-100/80 leading-relaxed">
                Satu pintu layanan KRS Paket Wajib, jadwal kuliah, KHS &amp; Transkrip, tata usaha, dan ORMAWA Program Sarjana (S1).
              </p>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => setActiveTab('info')}
                className="w-full flex items-center justify-between gap-2.5 p-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] backdrop-blur-md border border-white/15 hover:border-[#F5C400]/40 text-left transition cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#F5C400]/15 border border-[#F5C400]/35 text-[#F5C400] flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">Info Akademik</div>
                    <div className="text-[10.5px] text-emerald-100/75 truncate">Kalender, poster &amp; jadwal kuliah</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-200/70 shrink-0 group-hover:translate-x-0.5 transition" />
              </button>

              <button
                onClick={() => setActiveTab('unduh')}
                className="w-full flex items-center justify-between gap-2.5 p-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] backdrop-blur-md border border-white/15 hover:border-[#F5C400]/40 text-left transition cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#F5C400]/15 border border-[#F5C400]/35 text-[#F5C400] flex items-center justify-center shrink-0">
                    <Download className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">Unduh File</div>
                    <div className="text-[10.5px] text-emerald-100/75 truncate">Buku pedoman &amp; dokumen 5 Prodi S1</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-200/70 shrink-0 group-hover:translate-x-0.5 transition" />
              </button>

              <button
                onClick={() => setActiveTab('profil')}
                className="w-full flex items-center justify-between gap-2.5 p-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] backdrop-blur-md border border-white/15 hover:border-[#F5C400]/40 text-left transition cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#F5C400]/15 border border-[#F5C400]/35 text-[#F5C400] flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">Profil &amp; Galeri Ma&apos;had</div>
                    <div className="text-[10.5px] text-emerald-100/75 truncate">Sejarah, visi-misi &amp; Prodi S1</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-200/70 shrink-0 group-hover:translate-x-0.5 transition" />
              </button>
            </div>
          </div>

          {/* Footer Kiri (HTML Entity bersih bebas ?) */}
          <div className="relative z-10 hidden md:flex flex-wrap items-center gap-x-1.5 text-[10.5px] text-emerald-200/75">
            <span>&copy; 2026 IAI Nurul Iman</span>
            <span>&bull;</span>
            <button onClick={() => setShowBantuan(true)} className="underline hover:text-white cursor-pointer">
              Layanan Pesan TU
            </button>
          </div>
        </aside>

        {/* PANEL KANAN: LATAR FUTURISTIK + LOGO BULAT + KARTU LOGIN */}
        <main
          className="relative flex-1 min-w-0 flex flex-col items-center justify-center p-5 md:p-6 lg:p-10 overflow-hidden"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 15%, rgba(0,91,75,0.08) 0%, transparent 45%), radial-gradient(circle at 15% 25%, rgba(245,196,0,0.09) 0%, transparent 40%)'
          }}
        >
          {/* Siluet Pegunungan Geometris Bawah */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 320"
            preserveAspectRatio="none"
            className="pointer-events-none select-none absolute bottom-0 inset-x-0 w-full h-48 md:h-60 lg:h-72 z-0"
          >
            <polygon points="0,320 0,210 170,115 350,245 550,95 760,260 990,140 1200,265 1200,320" fill="#DCEAE6" />
            <polygon points="0,320 90,235 280,175 470,285 690,155 890,275 1090,185 1200,240 1200,320" fill="#C7DFD9" fillOpacity="0.82" />
            <polygon points="0,320 210,250 420,305 640,215 840,300 1060,230 1200,295 1200,320" fill="#B6D4CD" fillOpacity="0.58" />
          </svg>

          <div className="relative z-10 w-full max-w-[400px] space-y-4">
            {/* Logo Bulat IAINI di atas Heading "Masuk ke Siakad" */}
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="relative">
                <div className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-[#005B4B]/25 via-emerald-300/30 to-[#F5C400]/35 blur-md" />
                <div className="relative w-16 h-16 rounded-full bg-white p-2 shadow-lg ring-2 ring-[#005B4B]/15 flex items-center justify-center">
                  <LogoIaini className="w-12 h-12" fallbackClassName="w-8 h-8 text-[#005B4B]" />
                </div>
              </div>
              <div className="space-y-0.5">
                <h2 className="text-xl lg:text-2xl font-black text-slate-900 tracking-tight">Masuk ke Siakad</h2>
                <p className="text-xs text-slate-500">Gunakan akun resmi SIAKAD IAINI S1 Anda untuk melanjutkan.</p>
              </div>
            </div>

            {/* Kartu Login Glass-Futuristik */}
            <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-[0_18px_50px_rgba(0,72,58,0.12)] border border-white ring-1 ring-slate-200/80 overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-[#00483A] via-emerald-500 to-[#F5C400]" />

              <form onSubmit={submitLogin} className="p-5 lg:p-6 space-y-3.5">
                <div className="grid grid-cols-4 gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/70">
                  {[
                    { id: 'MAHASISWA', label: 'Mhs' },
                    { id: 'DOSEN', label: 'Dosen' },
                    { id: 'TU', label: 'TU' },
                    { id: 'ORMAWA', label: 'Ormawa' }
                  ].map((k) => (
                    <button
                      type="button"
                      key={k.id}
                    onClick={() => {
  setKelompok(k.id);
  setIdentifier('');
  setDropdownOpen(false);
  setOpsiErr('');
  setAuthErr('');
}}
                      className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        kelompok === k.id
                          ? 'bg-gradient-to-r from-[#005B4B] to-[#00735E] text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider uppercase text-slate-400">
                  <span className="flex-1 h-px bg-slate-200" />
                  <span className="inline-flex items-center gap-1"><ShieldCheck className="w-3 h-3 text-[#005B4B]" /> Portal {kelompok}</span>
                  <span className="flex-1 h-px bg-slate-200" />
                </div>

                {/* Pencarian identitas dengan autocomplete */}
                <div ref={comboRef} className="space-y-1 relative">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      {kelompok === 'MAHASISWA' ? 'NIM / Nama Mahasiswa' : kelompok === 'DOSEN' ? 'Kode / Nama Dosen' : kelompok === 'TU' ? 'Username / Nama Tata Usaha' : 'Kode / Nama Organisasi ORMAWA'}
                    </label>
                    <span className="text-[10px] text-emerald-700 font-semibold shrink-0">
                      {(opsiCache[kelompok] || []).length > 0 ? `${opsiCache[kelompok].length} akun` : 'Cari / pilih'}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      required
                      autoComplete="off"
                      value={identifier}
                      onFocus={() => { setDropdownOpen(true); loadOpsiKelompok(kelompok); }}
                      onChange={(event) => {
                        setIdentifier(event.target.value);
                        setActiveOptionIndex(0);
                        setDropdownOpen(true);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') {
                          setDropdownOpen(false);
                          return;
                        }
                        if (event.key === 'ArrowDown') {
                          event.preventDefault();
                          if (!dropdownOpen) {
                            setDropdownOpen(true);
                            loadOpsiKelompok(kelompok);
                          }
                          setActiveOptionIndex((current) => Math.min(current + 1, Math.max(opsiFiltered.length - 1, 0)));
                          return;
                        }
                        if (event.key === 'ArrowUp') {
                          event.preventDefault();
                          setActiveOptionIndex((current) => Math.max(current - 1, 0));
                          return;
                        }
                        if (event.key === 'Enter' && dropdownOpen && opsiFiltered.length > 0) {
                          event.preventDefault();
                          const selected = opsiFiltered[Math.min(activeOptionIndex, opsiFiltered.length - 1)];
                          if (selected) {
                            setIdentifier(String(selected.value ?? ''));
                            setDropdownOpen(false);
                            setAuthErr('');
                          }
                        }
                      }}
                      placeholder={
                        kelompok === 'MAHASISWA' ? 'Cari nama mahasiswa atau NIM...'
                        : kelompok === 'DOSEN' ? 'Cari nama dosen atau kode...'
                        : kelompok === 'TU' ? 'Cari nama atau username TU...'
                        : 'Cari nama organisasi atau kode ORMAWA...'
                      }
                      className="w-full border border-slate-300 focus:border-[#005B4B] focus:ring-2 focus:ring-[#005B4B]/15 outline-none rounded-xl pl-3.5 pr-10 py-2.5 text-xs bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nextOpen = !dropdownOpen;
                        setActiveOptionIndex(0);
                        setDropdownOpen(nextOpen);
                        if (nextOpen) loadOpsiKelompok(kelompok);
                      }}
                      aria-label="Buka daftar akun"
                      aria-expanded={dropdownOpen}
                      className="text-slate-500 hover:text-[#005B4B] absolute right-2.5 top-2.5 cursor-pointer"
                    >
                      <ChevronDown className={`w-4 h-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                    </button>
                  </div>

                  {dropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-56 overflow-y-auto divide-y divide-slate-100">
                      {opsiLoading ? (
                        <div className="p-3 text-center text-[11px] text-slate-400">Memuat daftar {kelompok}...</div>
                      ) : opsiErr ? (
                        <div className="p-3 text-center text-[11px] text-red-600 space-y-1.5">
                          <div>{opsiErr}</div>
                          <button type="button" onClick={() => loadOpsiKelompok(kelompok, true)} className="text-[#005B4B] font-bold underline cursor-pointer">Muat ulang daftar</button>
                        </div>
                      ) : opsiFiltered.length === 0 ? (
                        <div className="p-3 text-center text-[11px] text-slate-400">
                          {(opsiCache[kelompok] || []).length === 0
                            ? 'Belum ada daftar akun dari server. Anda tetap bisa mengetik ID secara manual.'
                            : 'Tidak ada hasil yang cocok. Anda tetap bisa mengetik ID secara manual.'}
                        </div>
                      ) : (
                        <>
                          {opsiFiltered.slice(0, 80).map((option, index) => (
                            <button
                              type="button"
                              key={`${kelompok}-${option.value}`}
                              id={`login-option-${index}`}
                              onMouseEnter={() => setActiveOptionIndex(index)}
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => {
                                setIdentifier(String(option.value ?? ''));
                                setActiveOptionIndex(0);
                                setDropdownOpen(false);
                                setAuthErr('');
                              }}
                              className={`w-full text-left px-3 py-2 text-xs hover:bg-[#005B4B] hover:text-white transition cursor-pointer flex items-center justify-between gap-2 group ${
                                index === activeOptionIndex ? 'bg-emerald-50 font-bold text-[#005B4B]' : 'text-slate-700'
                              }`}
                            >
                              <span className="min-w-0">
                                <span className="block font-semibold truncate">{option.nama || option.value}</span>
                                {option.nama && option.nama.toUpperCase() !== String(option.value).toUpperCase() && (
                                  <span className="block text-[10.5px] opacity-75 truncate">{option.value}</span>
                                )}
                              </span>
                              {option.sub && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 group-hover:bg-white/20 group-hover:text-white shrink-0">{option.sub}</span>
                              )}
                            </button>
                          ))}
                          {opsiFiltered.length > 80 && (
                            <div className="px-3 py-1.5 text-[10px] text-center text-slate-400 bg-slate-50">Menampilkan 80 dari {opsiFiltered.length} akun. Ketik untuk mempersempit pencarian.</div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* PIN / Password */}
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">PIN / Password</label>
                  <div className="relative">
                    <input
                      type={showPin ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="Masukkan PIN akun Anda"
                      className="w-full border border-slate-300 focus:border-[#005B4B] focus:ring-2 focus:ring-[#005B4B]/15 outline-none rounded-xl pl-3.5 pr-9 py-2.5 text-xs transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((s) => !s)}
                      className="text-slate-400 hover:text-slate-700 absolute right-3 top-2.5 cursor-pointer"
                      aria-label="Lihat atau sembunyikan PIN"
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Pertanyaan Keamanan Matematika */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Pertanyaan keamanan <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={resetCaptcha}
                      className="text-[11px] text-[#005B4B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> Ganti soal
                    </button>
                  </div>
                  <div className="bg-amber-50/90 border border-dashed border-amber-400 rounded-xl py-2 px-3 text-center font-extrabold text-xs text-slate-800 tracking-wide">
                    {captcha.teks}
                  </div>
                  <div className="relative">
                    <input
                      required
                      inputMode="numeric"
                      value={jawabanCaptcha}
                      onChange={(e) => setJawabanCaptcha(e.target.value)}
                      placeholder="Jawaban"
                      className="w-full border border-slate-300 focus:border-[#005B4B] focus:ring-2 focus:ring-[#005B4B]/15 outline-none rounded-xl pl-3.5 pr-9 py-2.5 text-xs transition"
                    />
                    <Pencil className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3" />
                  </div>
                </div>

                {authErr && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                    {authErr}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#005B4B] to-[#007862] hover:from-[#004A3D] hover:to-[#006351] text-white font-bold py-2.5 rounded-xl text-xs shadow-md shadow-[#005B4B]/20 transition cursor-pointer disabled:opacity-50"
                >
                  <KeyRound className="w-4 h-4" />
                  {loading ? 'Memverifikasi...' : 'Login Sekarang'}
                </button>
              </form>

              <div className="border-t border-slate-100 bg-slate-50/80 py-2.5 px-5 text-center">
                <button
                  type="button"
                  onClick={() => setShowBantuan(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005B4B] hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" /> Lupa PIN / Hubungi Layanan TU
                </button>
              </div>
            </div>
          </div>
        </main>

        {/* MODAL BANTUAN & KOTAK PESAN LAYANAN TU */}
        {showBantuan && (
          <div onClick={() => setShowBantuan(false)} className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
              <div className="bg-[#00483A] text-white px-5 py-3.5 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm">Lupa PIN &amp; Kotak Pesan Publik TU</div>
                  <div className="text-[11px] text-emerald-200">Reset PIN dilakukan oleh Ketua TU IAINI</div>
                </div>
                <button onClick={() => setShowBantuan(false)} className="cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={kirimPesan} className="p-5 space-y-3 text-xs">
                <p className="text-slate-600 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                  Lupa PIN? Kirimkan NIM/Kode Dosen dan nomor WhatsApp aktif di bawah ini agar diproses bagian Tata Usaha / Korespondensi.
                </p>
                <input required placeholder="Nama Lengkap / NIM / Kode Dosen" value={pesan.nama_pengirim} onChange={(e) => setPesan({ ...pesan, nama_pengirim: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2" />
                <input placeholder="No. WhatsApp / Email" value={pesan.kontak} onChange={(e) => setPesan({ ...pesan, kontak: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2" />
                <textarea required rows={3} placeholder="Tulis kendala login atau pertanyaan layanan akademik..." value={pesan.isi_pesan} onChange={(e) => setPesan({ ...pesan, isi_pesan: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2" />
                {pesanInfo && <div className="text-emerald-700 font-semibold">{pesanInfo}</div>}
                <button type="submit" className="w-full flex items-center justify-center gap-1.5 bg-[#005B4B] hover:bg-[#004639] text-white font-bold py-2.5 rounded-xl cursor-pointer">
                  <Send className="w-3.5 h-3.5" /> Kirim Pesan ke TU
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // MODE 2: HALAMAN PUBLIK (INFO AKADEMIK, UNDUH FILE, PROFIL & GALERI)
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#F2F6F5] text-slate-800 flex flex-col">
      <header className="bg-[#00483A] text-white border-b-4 border-[#F5C400] sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <button onClick={() => setActiveTab('beranda')} className="flex items-center gap-3 text-left cursor-pointer">
            <div className="w-10 h-10 rounded-full bg-white p-1 flex items-center justify-center shadow-xs">
              <LogoIaini className="w-8 h-8" fallbackClassName="w-6 h-6 text-[#00483A]" />
            </div>
            <div className="leading-tight">
              <div className="font-black text-sm tracking-wider">SIAKAD IAINI</div>
              <div className="text-[11px] text-[#F5C400]">Institut Agama Islam Nurul Iman</div>
            </div>
          </button>

          <nav className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
            {[
              { id: 'info', label: 'Info Akademik', icon: Calendar },
              { id: 'unduh', label: 'Unduh File', icon: Download },
              { id: 'profil', label: 'Profil & Galeri', icon: Building2 }
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg cursor-pointer transition ${
                  activeTab === t.id ? 'bg-white/15 text-[#F5C400] font-bold' : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <t.icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            ))}
            <button
              onClick={() => setActiveTab('beranda')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F5C400] hover:bg-amber-300 text-[#00382D] font-bold cursor-pointer ml-1"
            >
              <LogIn className="w-3.5 h-3.5" /> Masuk
            </button>
          </nav>
        </div>
      </header>

      {activeTab === 'info' && (
        <main className="max-w-7xl mx-auto w-full px-4 py-8 space-y-6">
          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2 text-slate-900">
              <Newspaper className="w-5 h-5 text-[#005B4B]" /> Poster &amp; Pengumuman Akademik
            </h2>
            {mediaByKat.pengumuman.length ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {mediaByKat.pengumuman.map((m) => (
                  <div key={m.id_media} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    {m.gambar_url && (
                      <img src={m.gambar_url} alt={m.judul} onClick={() => setZoomImg(m)} className="w-full h-40 object-cover cursor-zoom-in border-b" />
                    )}
                    <div className="p-4 space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">{m.kategori}</span>
                        <span className="text-slate-400">{m.tanggal_label}</span>
                      </div>
                      <div className="font-bold text-sm">{m.judul}</div>
                      <p className="text-xs text-slate-600">{m.deskripsi}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 text-xs text-slate-500">
                Belum ada poster pengumuman aktif di CMS Publik.
              </div>
            )}
          </section>

          <div className="grid lg:grid-cols-3 gap-5">
            <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h2 className="font-bold text-base flex items-center gap-2"><Calendar className="w-4 h-4 text-[#005B4B]" /> Kalender Akademik Ma&apos;had</h2>
              <div className="divide-y divide-slate-100 text-xs">
                {mediaByKat.kalender.length ? mediaByKat.kalender.map((k) => (
                  <div key={k.id_media} className="py-2.5">
                    <div className="font-bold text-[#005B4B]">{k.tanggal_label}</div>
                    <div className="font-semibold text-slate-800">{k.judul}</div>
                    <div className="text-slate-500">{k.deskripsi}</div>
                  </div>
                )) : (
                  <div className="py-4 text-slate-500">Belum ada agenda kalender akademik (kategori KALENDER di CMS).</div>
                )}
              </div>
            </section>

            <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-base">Preview Jadwal Kuliah S1 (Pagi &amp; Siang)</h2>
                <div className="flex gap-2 text-xs">
                  <select value={filterProdiJdw} onChange={(e) => setFilterProdiJdw(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">
                    <option value="">Semua Prodi S1</option>
                    {['HKI', 'MPI', 'PBA', 'IHA', 'IAT'].map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <select value={filterSesiJdw} onChange={(e) => setFilterSesiJdw(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">
                    <option value="ALL">Pagi &amp; Siang</option>
                    <option value="PAGI">Kuliah Pagi</option>
                    <option value="SIANG">Kuliah Siang</option>
                  </select>
                </div>
              </div>
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-slate-100 border-y border-slate-200">
                      <th className="p-2">Kelas</th><th className="p-2">Mata Kuliah</th><th className="p-2">Dosen</th><th className="p-2">Hari &amp; Jam</th><th className="p-2">Ruang</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {jadwalFiltered.map((j) => (
                      <tr key={j.id_jadwal || `${j.kelas}-${j.kode_mk}`}>
                        <td className="p-2 font-bold text-[#005B4B]">{j.kelas}</td>
                        <td className="p-2 font-semibold">{j.nama_mk}</td>
                        <td className="p-2">{j.nama_dosen || j.kode_dosen || '-'}</td>
                        <td className="p-2">{j.hari} {j.jam_mulai ? `(${j.jam_mulai}-${j.jam_selesai || ''})` : ''}</td>
                        <td className="p-2">{j.ruang || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </main>
      )}

      {activeTab === 'unduh' && (
        <main className="max-w-5xl mx-auto w-full px-4 py-8">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Katalog Buku Pedoman &amp; Dokumen Publik S1</h2>
                <p className="text-xs text-slate-500">Dokumen akademik resmi yang dapat diunduh langsung tanpa login</p>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input value={qUnduh} onChange={(e) => setQUnduh(e.target.value)} placeholder="Cari pedoman / prodi..." className="border border-slate-300 rounded-lg pl-8 pr-3 py-2 text-xs w-60" />
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {katalogUnduh.map((d) => (
                <div key={d.id_media} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-slate-800 text-sm">{d.judul}</div>
                    <div className="text-slate-500">{d.kategori} &bull; {d.tanggal_label} &mdash; {d.deskripsi}</div>
                  </div>
                  <a href={d.tautan || 'https://iaini.ac.id/'} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 bg-[#005B4B] hover:bg-[#004639] text-white font-bold px-3.5 py-2 rounded-lg shrink-0">
                    <ExternalLink className="w-3.5 h-3.5" /> Buka / Unduh
                  </a>
                </div>
              ))}
            </div>
          </div>
        </main>
      )}

      {activeTab === 'profil' && (
        <main className="max-w-7xl mx-auto w-full px-4 py-8 space-y-6">
          <div className="grid md:grid-cols-2 gap-5">
            {(beranda?.profil?.length ? beranda.profil : [
              { kunci: 'SEJARAH', label: "Sejarah & Profil Ma'had IAINI", isi: "Institut Agama Islam Nurul Iman (IAINI) Parung - Bogor menyelenggarakan pendidikan tinggi Islam terpadu berbasis pesantren/ma'had dengan skema pendidikan penuh beasiswa." },
              { kunci: 'VISI_MISI', label: 'Visi & Misi Institusi', isi: 'Mencetak sarjana muslim berilmu amaliah, beramal ilmiah, berakhlakul karimah, serta menguasai keilmuan Syariah, Tarbiyah, dan Ushuluddin.' }
            ]).map((p) => (
              <div key={p.kunci} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-2">
                <div className="text-xs font-bold uppercase text-[#005B4B]">{p.kunci}</div>
                <h2 className="text-lg font-bold">{p.label}</h2>
                <p className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">{p.isi}</p>
              </div>
            ))}
          </div>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2"><Building2 className="w-5 h-5 text-[#005B4B]" /> 5 Program Studi Sarjana (S1) IAINI</h2>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {(beranda?.prodi || []).map((p) => (
                <div key={p.kode_prodi} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-bold text-[#005B4B]">{p.jenjang || 'S1'} &bull; {p.kode_prodi}</div>
                  <div className="font-bold text-sm text-slate-800">{p.nama_prodi}</div>
                  <div className="text-xs text-slate-500">{p.fakultas || 'IAI Nurul Iman'}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2"><ImageIcon className="w-5 h-5 text-[#005B4B]" /> Galeri Foto Kampus &amp; Ma&apos;had</h2>
            {mediaByKat.galeri.length ? (
              <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
                {mediaByKat.galeri.map((g) => (
                  <div key={g.id_media} onClick={() => setZoomImg(g)} className="rounded-xl overflow-hidden border border-slate-200 cursor-zoom-in group">
                    {g.gambar_url && <img src={g.gambar_url} alt={g.judul} className="w-full h-40 object-cover group-hover:scale-105 transition" />}
                    <div className="p-2.5 text-xs font-semibold text-slate-700">{g.judul}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Belum ada foto galeri. Tambahkan kategori <b>GALERI</b> pada CMS Publik.</p>
            )}
          </section>
        </main>
      )}

      {zoomImg && (
        <div onClick={() => setZoomImg(null)} className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#00483A] text-white flex justify-between items-center text-sm font-bold">
              <span>{zoomImg.judul}</span>
              <button onClick={() => setZoomImg(null)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <img src={zoomImg.gambar_url} alt={zoomImg.judul} className="w-full max-h-[75vh] object-contain bg-slate-900" />
            {zoomImg.deskripsi && <div className="p-4 text-xs text-slate-600">{zoomImg.deskripsi}</div>}
          </div>
        </div>
      )}
    </div>
  );
}



