import { useEffect, useState } from 'react';
import { Search, KeyRound, QrCode, Copy, Check, BarChart3 } from 'lucide-react';
import { apiFetch } from '../api';
import { exportCsv } from '../utils/exportCsv';
import TuKhsCetak from './TuKhsCetak';
import TuGeneratorDokumen from './TuGeneratorDokumen';
import TuAbsensiCopas from './TuAbsensiCopas';

const UNIT_RESMI_IAINI = [
  'REKTOR-IAINI', 'WR1-IAINI', 'WR2-IAINI', 'WR3-IAINI', 'BAAK-IAINI', 'BAUK-IAINI',
  'TU-IAINI', 'KORESPONDENSI-IAINI', 'LPPM-IAINI', 'LPM-IAINI', 'PERPUS-IAINI',
  'HKI-IAINI', 'MPI-IAINI', 'PBA-IAINI', 'IHA-IAINI', 'IAT-IAINI',
  'DEMA-IAINI', 'SEMA-IAINI', 'HMPSHKI-IAINI', 'HMPSMPI-IAINI', 'HMPSPBA-IAINI',
  'HMPSIHA-IAINI', 'HMPSIAT-IAINI', 'KSR-IAINI', 'RACANA-IAINI', 'MENWA-IAINI'
];

const KATEGORI_SURAT = [
  'A1 - Surat Keputusan', 'A2 - Surat Tugas', 'A3 - Surat Edaran', 'A4 - Undangan',
  'B1 - Surat Keterangan Aktif (SKMA)', 'B2 - Izin Penelitian/PKL', 'B3 - Rekomendasi',
  'C1 - Kerjasama/MoU', 'C2 - Permohonan', 'D1 - Berita Acara', 'D8 - Arsip Umum'
];

export default function PanelTu({ token, user, subTab }) {
  const caps = user?.caps || {};
  const defaultProdi = user?.prodiScope && user.prodiScope !== 'ALL' ? user.prodiScope : 'HKI';

  const [ringkasan, setRingkasan] = useState(null);
  const [mhsList, setMhsList] = useState([]);
  const [qMhs, setQMhs] = useState('');
  const [mhsForm, setMhsForm] = useState({ nim: '', nama_lengkap: '', kode_prodi: defaultProdi, angkatan: '2026', semester: 1, kelas: '' });
  const [mkPaste, setMkPaste] = useState('');
  const [jdwForm, setJdwForm] = useState({ kode_periode: '2026/2027', kode_prodi: defaultProdi, kelas: '', kode_mk: '', nama_mk: '', sks: 2, kode_dosen: '', nama_dosen: '', hari: 'SABTU', jam_mulai: '09.00', jam_selesai: '10.15', kelompok_waktu: 'PAGI', ruang: '' });

  const [suratList, setSuratList] = useState([]);
  const [suratForm, setSuratForm] = useState({ alur: 'KELUAR', kode_unit: 'BAAK-IAINI', nomor_resmi: '', perihal: '', pejabat_ttd: '', file_url: '', kategori: 'A1', kirim: '01', sifat: 'B' });

  const [kemahasiswaan, setKemahasiswaan] = useState([]);
  const [kemForm, setKemForm] = useState({ nim: '', nama_mahasiswa: '', jenis: 'PRESTASI', tingkat: 'KAMPUS', judul: '', poin: 10 });

  const [qrList, setQrList] = useState([]);
  const [qrForm, setQrForm] = useState({ kode_prodi: defaultProdi, jabatan_ttd: 'Ketua Program Studi', nama_pejabat: '', nidn_nip: '', qr_url: '' });

  const [sistem, setSistem] = useState({ tahun_akademik: [], media_cms: [], profil_cms: [], pesan_publik: [], log_audit: [], kegiatan_ormawa: [] });
  const [cmsForm, setCmsForm] = useState({ kategori: 'PENGUMUMAN', judul: '', deskripsi: '', gambar_url: '', tautan: '' });
  const [profilForm, setProfilForm] = useState({ kunci: 'SEJARAH', label: 'Sejarah IAINI', isi: '' });
  const [taForm, setTaForm] = useState({ kode_periode: '2026/2027', nama_periode: 'Tahun Akademik 2026/2027 Genap' });
  const [filterAudit, setFilterAudit] = useState('');

  const [akunList, setAkunList] = useState([]);
  const [qAkun, setQAkun] = useState('');
  const [pinResetVal, setPinResetVal] = useState('123456');
  const [copiedUrl, setCopiedUrl] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setMsg('');
    if (subTab === 'master') {
      apiFetch('/api/tu/ringkasan', { token }).then(setRingkasan).catch(() => {});
      apiFetch('/api/tu/mahasiswa', { token }).then((r) => setMhsList(r.items || [])).catch(() => {});
    } else if (subTab === 'surat') {
      apiFetch('/api/tu/surat', { token }).then((r) => setSuratList(r.items || [])).catch(() => {});
    } else if (subTab === 'kemahasiswaan_tu') {
      apiFetch('/api/tu/kemahasiswaan', { token }).then((r) => setKemahasiswaan(r.items || [])).catch(() => {});
      apiFetch('/api/tu/sistem', { token }).then(setSistem).catch(() => {});
    } else if (subTab === 'qr_ttd') {
      apiFetch('/api/tu/qr-ttd', { token }).then((r) => setQrList(r.items || [])).catch(() => {});
    } else if (subTab === 'cms_audit') {
      apiFetch('/api/tu/sistem', { token }).then(setSistem).catch(() => {});
    } else if (subTab === 'reset_pin') {
      apiFetch('/api/auth/pengguna', { token }).then((r) => setAkunList(r.items || [])).catch((e) => setMsg(e.message));
    }
  }, [subTab, token]);

  if (subTab === 'khs_nilai_tu') return <TuKhsCetak token={token} user={user} />;
  if (subTab === 'generator_tu') return <TuGeneratorDokumen token={token} user={user} />;
  if (subTab === 'absensi_tu') return <TuAbsensiCopas token={token} />;

  const copyLink = (url) => {
    navigator.clipboard?.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(''), 2000);
  };

  const cariMahasiswa = async (e) => {
    e.preventDefault();
    const r = await apiFetch(`/api/tu/mahasiswa?q=${encodeURIComponent(qMhs)}`, { token });
    setMhsList(r.items || []);
  };

  const simpanMahasiswa = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/tu/mahasiswa', { token, method: 'POST', body: mhsForm });
      setMhsForm({ ...mhsForm, nim: '', nama_lengkap: '' });
      const r = await apiFetch('/api/tu/mahasiswa', { token });
      setMhsList(r.items || []);
      setMsg('Data mahasiswa S1 berhasil disimpan.');
    } catch (err) { setMsg(err.message); }
  };

  const imporPaketMk = async () => {
    const items = mkPaste.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((line) => {
      const [kode_mk, nama_mk, sks, semester_rekomendasi, kode_prodi] = line.split(/[\t,;]+/).map((x) => x.trim());
      return { kode_mk, nama_mk, sks: Number(sks || 2), semester_rekomendasi: Number(semester_rekomendasi || 1), kode_prodi: kode_prodi || defaultProdi };
    });
    try {
      const r = await apiFetch('/api/tu/mata-kuliah/impor', { token, method: 'POST', body: { items } });
      setMkPaste('');
      setMsg(`${r.tersimpan} mata kuliah paket berhasil diimpor.`);
    } catch (err) { setMsg(err.message); }
  };

  const tambahJadwal = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/tu/jadwal', { token, method: 'POST', body: jdwForm });
      setJdwForm({ ...jdwForm, kode_mk: '', nama_mk: '' });
      setMsg('Jadwal kuliah baru berhasil ditambahkan (bebas bentrok ruang/dosen).');
    } catch (err) { setMsg(err.message); }
  };

  const simpanSurat = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/tu/surat', {
        token,
        method: 'POST',
        body: {
          ...suratForm,
          auto_pola: suratForm.nomor_resmi ? null : { area: 'INT', kategori: suratForm.kategori, kirim: suratForm.kirim, konteks: 'AKD', sifat: suratForm.sifat }
        }
      });
      setSuratForm({ ...suratForm, nomor_resmi: '', perihal: '', file_url: '' });
      const r = await apiFetch('/api/tu/surat', { token });
      setSuratList(r.items || []);
      setMsg('Arsip surat resmi fix berhasil dicatat.');
    } catch (err) { setMsg(err.message); }
  };

  const simpanKemahasiswaan = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/tu/kemahasiswaan', { token, method: 'POST', body: kemForm });
      setKemForm({ ...kemForm, nim: '', nama_mahasiswa: '', judul: '' });
      const r = await apiFetch('/api/tu/kemahasiswaan', { token });
      setKemahasiswaan(r.items || []);
      setMsg('Catatan kemahasiswaan berhasil disimpan.');
    } catch (err) { setMsg(err.message); }
  };

  const simpanQrTtd = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/tu/qr-ttd', { token, method: 'POST', body: qrForm });
      const r = await apiFetch('/api/tu/qr-ttd', { token });
      setQrList(r.items || []);
      setMsg(`QR TTD ${qrForm.kode_prodi} berhasil disimpan.`);
    } catch (err) { setMsg(err.message); }
  };

  const verifikasiKegiatan = async (id, status) => {
    try {
      await apiFetch(`/api/tu/ormawa-kegiatan/${id}`, { token, method: 'PATCH', body: { status } });
      const r = await apiFetch('/api/tu/sistem', { token });
      setSistem(r);
      setMsg(`Status kegiatan ORMAWA diubah menjadi ${status}.`);
    } catch (err) { setMsg(err.message); }
  };

  const terbitkanCms = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/tu/media-cms', { token, method: 'POST', body: cmsForm });
      setCmsForm({ kategori: 'PENGUMUMAN', judul: '', deskripsi: '', gambar_url: '', tautan: '' });
      const r = await apiFetch('/api/tu/sistem', { token });
      setSistem(r);
      setMsg('Konten CMS berhasil diterbitkan ke Beranda Publik.');
    } catch (err) { setMsg(err.message); }
  };

  const simpanProfilCms = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/tu/profil-cms', { token, method: 'POST', body: profilForm });
      setMsg(`Profil CMS (${profilForm.kunci}) berhasil diperbarui.`);
    } catch (err) { setMsg(err.message); }
  };

  const aktifkanPeriode = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/tu/tahun-akademik/aktif', { token, method: 'POST', body: taForm });
      const r = await apiFetch('/api/tu/sistem', { token });
      setSistem(r);
      setMsg(`Periode aktif diubah ke ${taForm.kode_periode}.`);
    } catch (err) { setMsg(err.message); }
  };

  const cariAkun = async (e) => {
    e.preventDefault();
    const r = await apiFetch(`/api/auth/pengguna?q=${encodeURIComponent(qAkun)}`, { token });
    setAkunList(r.items || []);
  };

  const eksekusiResetPin = async (username) => {
    try {
      const r = await apiFetch('/api/auth/reset-pin', { token, method: 'POST', body: { username, pin_baru: pinResetVal } });
      setMsg(r.message);
    } catch (err) { setMsg(err.message); }
  };

  const originUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const maxProdiCount = Math.max(1, ...(ringkasan?.distribusi_prodi || []).map((d) => d.jumlah));

  return (
    <div className="space-y-5">
      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">{msg}</div>}

      {/* 1. MASTER, GRAFIK PRODI S1, DEEP-LINK s.id, PAKET MK & JADWAL ANTI-BENTROK */}
      {subTab === 'master' && (
        <div className="space-y-5 text-xs">
          {ringkasan && (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              {Object.entries(ringkasan.counts).map(([k, v]) => (
                <div key={k} className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                  <div className="text-[11px] text-slate-500 uppercase">{k.replace(/_/g, ' ')}</div>
                  <div className="text-xl font-extrabold text-emerald-900">{v}</div>
                </div>
              ))}
            </div>
          )}

          {/* Grafik Distribusi 5 Prodi S1 + Kartu Deep-Link s.id/TU-IAINI */}
          <div className="grid lg:grid-cols-2 gap-5">
            <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h3 className="font-bold text-sm flex items-center gap-1.5"><BarChart3 className="w-4 h-4 text-emerald-700" /> Sebaran Mahasiswa 5 Prodi S1</h3>
              <div className="space-y-2">
                {(ringkasan?.distribusi_prodi || []).map((d) => (
                  <div key={d.kode_prodi} className="space-y-0.5">
                    <div className="flex justify-between font-semibold">
                      <span>Prodi {d.kode_prodi}</span><span>{d.jumlah} mhs</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-700 rounded-full" style={{ width: `${Math.round((d.jumlah / maxProdiCount) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {caps.canAudit && (
              <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5">
                <h3 className="font-bold text-sm">Pintasan Deep-Link s.id/TU-IAINI (Siap Salin)</h3>
                {[
                  { label: 'Login Mahasiswa S1', url: `${originUrl}/?tab=login_mhs` },
                  { label: 'Login Dosen S1', url: `${originUrl}/?tab=login_dsn` },
                  { label: 'Login TU & Akademik', url: `${originUrl}/?tab=login_tu` },
                  { label: 'Info, Kalender & Jadwal', url: `${originUrl}/?tab=info` },
                  { label: 'Katalog Unduhan Publik', url: `${originUrl}/?tab=unduh` }
                ].map((l) => (
                  <div key={l.label} className="flex items-center justify-between gap-2 bg-slate-50 border rounded-lg px-3 py-1.5">
                    <span className="font-semibold">{l.label}</span>
                    <button onClick={() => copyLink(l.url)} className="flex items-center gap-1 text-emerald-800 font-bold cursor-pointer">
                      {copiedUrl === l.url ? <><Check className="w-3.5 h-3.5" /> Disalin</> : <><Copy className="w-3.5 h-3.5" /> Salin URL</>}
                    </button>
                  </div>
                ))}
              </section>
            )}
          </div>

          <div className="grid lg:grid-cols-3 gap-5">
            {caps.canAkademik && (
              <form onSubmit={simpanMahasiswa} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h3 className="font-bold text-sm">Tambah / Update Mahasiswa S1</h3>
                <input required placeholder="NIM (10 digit)" value={mhsForm.nim} onChange={(e) => setMhsForm({ ...mhsForm, nim: e.target.value })} className="w-full border border-slate-300 rounded-lg p-2" />
                <input required placeholder="Nama Lengkap" value={mhsForm.nama_lengkap} onChange={(e) => setMhsForm({ ...mhsForm, nama_lengkap: e.target.value })} className="w-full border border-slate-300 rounded-lg p-2" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={mhsForm.kode_prodi} disabled={user?.prodiScope && user.prodiScope !== 'ALL'} onChange={(e) => setMhsForm({ ...mhsForm, kode_prodi: e.target.value })} className="border border-slate-300 rounded-lg p-2 bg-white">
                    {['HKI', 'MPI', 'PBA', 'IHA', 'IAT'].map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <input placeholder="Kelas (mis. MPI 2A)" value={mhsForm.kelas} onChange={(e) => setMhsForm({ ...mhsForm, kelas: e.target.value })} className="border border-slate-300 rounded-lg p-2" />
                </div>
                <button type="submit" className="w-full bg-emerald-700 text-white font-bold py-2 rounded-lg cursor-pointer">Simpan Mahasiswa</button>
              </form>
            )}

            <section className={`${caps.canAkademik ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold">Direktori Mahasiswa S1 (Scope: {ringkasan?.scope || user?.prodiScope || 'ALL'})</h3>
                  <button type="button" onClick={() => exportCsv('direktori-mahasiswa-s1', mhsList)} className="border border-slate-300 px-2.5 py-1 rounded-lg font-semibold cursor-pointer">Export CSV</button>
                </div>
                <form onSubmit={cariMahasiswa} className="flex gap-1.5">
                  <input value={qMhs} onChange={(e) => setQMhs(e.target.value)} placeholder="Cari NIM / Nama / Kelas..." className="border border-slate-300 rounded-lg px-3 py-1" />
                  <button type="submit" className="bg-slate-800 text-white px-3 py-1 rounded-lg cursor-pointer"><Search className="w-3.5 h-3.5" /></button>
                </form>
              </div>
              <div className="max-h-72 overflow-y-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-100 border-y border-slate-200">
                      <th className="p-2">NIM</th><th className="p-2">Nama</th><th className="p-2">Prodi / Kelas</th><th className="p-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {mhsList.map((m) => (
                      <tr key={m.nim}>
                        <td className="p-2 font-mono">{m.nim}</td>
                        <td className="p-2 font-semibold">{m.nama_lengkap}</td>
                        <td className="p-2">{m.kode_prodi} • {m.kelas || '-'}</td>
                        <td className="p-2 font-bold text-emerald-700">{m.status_mahasiswa}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Impor Paket MK + Tambah Jadwal Anti-Bentrok */}
          {caps.canAkademik && (
            <div className="grid lg:grid-cols-2 gap-5">
              <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5">
                <h3 className="font-bold text-sm">Impor Paket Mata Kuliah (Copas Spreadsheet)</h3>
                <p className="text-slate-500">Format: <b>KodeMK [Tab] NamaMK [Tab] SKS [Tab] Semester [Tab] Prodi</b></p>
                <textarea rows={4} value={mkPaste} onChange={(e) => setMkPaste(e.target.value)} placeholder={'MPI101\tPengantar Manajemen\t2\t1\tMPI'} className="w-full border rounded-lg p-2 font-mono" />
                <button type="button" onClick={imporPaketMk} className="bg-emerald-700 text-white font-bold px-4 py-2 rounded-lg cursor-pointer">Impor Paket MK</button>
              </section>

              <form onSubmit={tambahJadwal} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5">
                <h3 className="font-bold text-sm">Tambah Jadwal Kelas (Anti-Bentrok Ruang & Dosen)</h3>
                <div className="grid grid-cols-3 gap-2">
                  <input required placeholder="Kelas (HKI 2A)" value={jdwForm.kelas} onChange={(e) => setJdwForm({ ...jdwForm, kelas: e.target.value })} className="border rounded p-2" />
                  <input required placeholder="Kode MK" value={jdwForm.kode_mk} onChange={(e) => setJdwForm({ ...jdwForm, kode_mk: e.target.value })} className="border rounded p-2" />
                  <input required placeholder="Nama MK" value={jdwForm.nama_mk} onChange={(e) => setJdwForm({ ...jdwForm, nama_mk: e.target.value })} className="border rounded p-2" />
                  <input placeholder="Kode Dosen" value={jdwForm.kode_dosen} onChange={(e) => setJdwForm({ ...jdwForm, kode_dosen: e.target.value })} className="border rounded p-2" />
                  <input placeholder="Hari (SABTU)" value={jdwForm.hari} onChange={(e) => setJdwForm({ ...jdwForm, hari: e.target.value })} className="border rounded p-2" />
                  <input placeholder="Ruang (R.101)" value={jdwForm.ruang} onChange={(e) => setJdwForm({ ...jdwForm, ruang: e.target.value })} className="border rounded p-2" />
                  <input placeholder="Mulai (09.00)" value={jdwForm.jam_mulai} onChange={(e) => setJdwForm({ ...jdwForm, jam_mulai: e.target.value })} className="border rounded p-2" />
                  <input placeholder="Selesai (10.15)" value={jdwForm.jam_selesai} onChange={(e) => setJdwForm({ ...jdwForm, jam_selesai: e.target.value })} className="border rounded p-2" />
                  <select value={jdwForm.kelompok_waktu} onChange={(e) => setJdwForm({ ...jdwForm, kelompok_waktu: e.target.value })} className="border rounded p-2 bg-white">
                    <option value="PAGI">PAGI</option><option value="SIANG">SIANG</option>
                  </select>
                </div>
                <button type="submit" className="bg-emerald-700 text-white font-bold px-4 py-2 rounded-lg cursor-pointer">Simpan Jadwal Anti-Bentrok</button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* 2. ARSIP SURAT RESMI FIX (26 UNIT & 31 KATEGORI) */}
      {subTab === 'surat' && (
        <div className="grid lg:grid-cols-3 gap-5 text-xs">
          {caps.canSurat && (
            <form onSubmit={simpanSurat} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5">
              <h3 className="font-bold text-sm">Register Arsip Surat Fix (26 Unit & 31 Kategori)</h3>
              <div className="grid grid-cols-2 gap-2">
                <select value={suratForm.alur} onChange={(e) => setSuratForm({ ...suratForm, alur: e.target.value })} className="border rounded-lg p-2 bg-white">
                  <option value="KELUAR">SURAT KELUAR</option><option value="MASUK">SURAT MASUK</option>
                </select>
                <select value={suratForm.kode_unit} onChange={(e) => setSuratForm({ ...suratForm, kode_unit: e.target.value })} className="border rounded-lg p-2 bg-white">
                  {UNIT_RESMI_IAINI.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
                <select value={suratForm.kategori} onChange={(e) => setSuratForm({ ...suratForm, kategori: e.target.value })} className="border rounded-lg p-2 bg-white">
                  {KATEGORI_SURAT.map((k) => <option key={k} value={k.split(' ')[0]}>{k}</option>)}
                </select>
                <select value={suratForm.kirim} onChange={(e) => setSuratForm({ ...suratForm, kirim: e.target.value })} className="border rounded-lg p-2 bg-white">
                  <option value="01">01 - Pondok Putra</option>
                  <option value="02">02 - Pondok Putri</option>
                </select>
              </div>
              <input placeholder="Nomor Surat (kosongkan = Auto-Generate Pola IAINI)" value={suratForm.nomor_resmi} onChange={(e) => setSuratForm({ ...suratForm, nomor_resmi: e.target.value })} className="w-full border rounded-lg p-2" />
              <input required placeholder="Perihal Surat" value={suratForm.perihal} onChange={(e) => setSuratForm({ ...suratForm, perihal: e.target.value })} className="w-full border rounded-lg p-2" />
              <input placeholder="Pejabat Penandatangan" value={suratForm.pejabat_ttd} onChange={(e) => setSuratForm({ ...suratForm, pejabat_ttd: e.target.value })} className="w-full border rounded-lg p-2" />
              <input placeholder="Link File Drive (PDF/JPG/DOCX)" value={suratForm.file_url} onChange={(e) => setSuratForm({ ...suratForm, file_url: e.target.value })} className="w-full border rounded-lg p-2" />
              <button type="submit" className="w-full bg-emerald-700 text-white font-bold py-2 rounded-lg cursor-pointer">Catat Arsip Surat</button>
            </form>
          )}
          <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm">Buku Agenda Arsip Surat Resmi</h3>
              <button type="button" onClick={() => exportCsv('arsip-surat-iaini', suratList)} className="border border-slate-300 px-2.5 py-1 rounded-lg font-semibold cursor-pointer">Export CSV</button>
            </div>
            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
              {suratList.map((s) => (
                <div key={s.no_tiket} className="py-2.5 flex justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-800">[{s.alur}] {s.perihal}</div>
                    <div className="text-slate-500 font-mono">No: {s.nomor_resmi} • Unit: {s.kode_unit} • TTD: {s.pejabat_ttd || '-'}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {s.file_url && <a href={s.file_url} target="_blank" rel="noreferrer" className="text-emerald-700 font-bold underline">Berkas</a>}
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">{s.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 3. KEMAHASISWAAN & VERIFIKASI ORMAWA */}
      {subTab === 'kemahasiswaan_tu' && (
        <div className="grid lg:grid-cols-2 gap-5 text-xs">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-sm">Catatan Prestasi, Keaktifan & Pelanggaran Mahasiswa</h3>
            {caps.canKemahasiswaan && (
              <form onSubmit={simpanKemahasiswaan} className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <input required placeholder="NIM" value={kemForm.nim} onChange={(e) => setKemForm({ ...kemForm, nim: e.target.value })} className="border rounded p-2 bg-white" />
                <input placeholder="Nama Mahasiswa" value={kemForm.nama_mahasiswa} onChange={(e) => setKemForm({ ...kemForm, nama_mahasiswa: e.target.value })} className="border rounded p-2 bg-white" />
                <select value={kemForm.jenis} onChange={(e) => setKemForm({ ...kemForm, jenis: e.target.value })} className="border rounded p-2 bg-white">
                  <option value="PRESTASI">PRESTASI</option><option value="KEAKTIFAN">KEAKTIFAN</option><option value="PELANGGARAN">PELANGGARAN</option>
                </select>
                <input type="number" placeholder="Poin" value={kemForm.poin} onChange={(e) => setKemForm({ ...kemForm, poin: e.target.value })} className="border rounded p-2 bg-white" />
                <input required placeholder="Judul Prestasi / Pelanggaran" value={kemForm.judul} onChange={(e) => setKemForm({ ...kemForm, judul: e.target.value })} className="col-span-2 border rounded p-2 bg-white" />
                <button type="submit" className="col-span-2 bg-emerald-700 text-white font-bold py-2 rounded cursor-pointer">Simpan Catatan</button>
              </form>
            )}
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {kemahasiswaan.map((c) => (
                <div key={c.id_catatan} className="py-2 flex justify-between">
                  <div><b>{c.nim}</b> • {c.judul}</div>
                  <span className={`font-bold ${c.jenis === 'PELANGGARAN' ? 'text-red-600' : 'text-emerald-700'}`}>{c.jenis} ({c.poin})</span>
                </div>
              ))}
            </div>
          </section>

          {caps.canVerifikasiOrmawa && (
            <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h3 className="font-bold text-sm">Verifikasi Kegiatan & Ruang ORMAWA</h3>
              <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                {(sistem.kegiatan_ormawa || []).map((k) => (
                  <div key={k.id_kegiatan} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold">[{k.kode_unit}] {k.nama_kegiatan}</div>
                      <div className="text-slate-500">{k.tgl_mulai} • Ruang {k.kode_ruang} • Status: {k.status}</div>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => verifikasiKegiatan(k.id_kegiatan, 'DISETUJUI')} className="bg-emerald-700 text-white px-2.5 py-1 rounded font-bold cursor-pointer">ACC</button>
                      <button onClick={() => verifikasiKegiatan(k.id_kegiatan, 'DITOLAK')} className="bg-red-600 text-white px-2.5 py-1 rounded font-bold cursor-pointer">Tolak</button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* 4. QR TTD KAPRODI / PEJABAT */}
      {subTab === 'qr_ttd' && (
        <div className="grid lg:grid-cols-3 gap-5 text-xs">
          <form onSubmit={simpanQrTtd} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm"><QrCode className="w-4 h-4 text-emerald-700" /> Kelola QR TTD Prodi / Lembaga</div>
            <select value={qrForm.kode_prodi} disabled={user?.prodiScope && user.prodiScope !== 'ALL'} onChange={(e) => setQrForm({ ...qrForm, kode_prodi: e.target.value })} className="w-full border rounded-lg p-2 bg-white">
              {['LEMBAGA', 'HKI', 'MPI', 'PBA', 'IHA', 'IAT'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <input required placeholder="Jabatan (mis. Kaprodi MPI)" value={qrForm.jabatan_ttd} onChange={(e) => setQrForm({ ...qrForm, jabatan_ttd: e.target.value })} className="w-full border rounded-lg p-2" />
            <input required placeholder="Nama Pejabat & Gelar" value={qrForm.nama_pejabat} onChange={(e) => setQrForm({ ...qrForm, nama_pejabat: e.target.value })} className="w-full border rounded-lg p-2" />
            <input placeholder="NIDN / NIP" value={qrForm.nidn_nip} onChange={(e) => setQrForm({ ...qrForm, nidn_nip: e.target.value })} className="w-full border rounded-lg p-2" />
            <input placeholder="URL Gambar QR TTD (Drive/CDN)" value={qrForm.qr_url} onChange={(e) => setQrForm({ ...qrForm, qr_url: e.target.value })} className="w-full border rounded-lg p-2" />
            <button type="submit" className="w-full bg-emerald-700 text-white font-bold py-2 rounded-lg cursor-pointer">Simpan QR TTD</button>
          </form>

          <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-sm">Daftar QR TTD Terdaftar</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {qrList.map((q) => (
                <div key={q.kode_prodi} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-emerald-700">{q.kode_prodi}</div>
                    <div className="font-bold text-slate-800">{q.nama_pejabat}</div>
                    <div className="text-slate-500">{q.jabatan_ttd} • {q.nidn_nip || '-'}</div>
                  </div>
                  {q.qr_url && <img src={q.qr_url} alt={q.kode_prodi} className="w-14 h-14 object-contain border rounded p-1" />}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 5. CMS LENGKAP, PROFIL KAMPUS, TAHUN AKADEMIK & LOG AUDIT */}
      {subTab === 'cms_audit' && (
        <div className="grid lg:grid-cols-2 gap-5 text-xs">
          {caps.canCms && (
            <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-sm">CMS Media (Poster, Kalender, Galeri, Unduhan)</h3>
              <form onSubmit={terbitkanCms} className="space-y-2 bg-slate-50 p-3 rounded-xl border">
                <select value={cmsForm.kategori} onChange={(e) => setCmsForm({ ...cmsForm, kategori: e.target.value })} className="w-full border rounded p-2 bg-white">
                  <option value="PENGUMUMAN">PENGUMUMAN / POSTER</option>
                  <option value="KALENDER">KALENDER AKADEMIK</option>
                  <option value="GALERI">GALERI FOTO KAMPUS</option>
                  <option value="UNDUHAN">KATALOG UNDUHAN PUBLIK</option>
                </select>
                <input required placeholder="Judul Konten" value={cmsForm.judul} onChange={(e) => setCmsForm({ ...cmsForm, judul: e.target.value })} className="w-full border rounded p-2 bg-white" />
                <input placeholder="URL Gambar (Poster / Galeri)" value={cmsForm.gambar_url} onChange={(e) => setCmsForm({ ...cmsForm, gambar_url: e.target.value })} className="w-full border rounded p-2 bg-white" />
                <input placeholder="Tautan File Unduhan (opsional)" value={cmsForm.tautan} onChange={(e) => setCmsForm({ ...cmsForm, tautan: e.target.value })} className="w-full border rounded p-2 bg-white" />
                <textarea placeholder="Deskripsi..." value={cmsForm.deskripsi} onChange={(e) => setCmsForm({ ...cmsForm, deskripsi: e.target.value })} className="w-full border rounded p-2 bg-white" />
                <button type="submit" className="bg-emerald-700 text-white font-bold px-4 py-1.5 rounded cursor-pointer">Terbitkan ke Beranda Publik</button>
              </form>

              <form onSubmit={simpanProfilCms} className="space-y-2 bg-slate-50 p-3 rounded-xl border">
                <div className="font-bold">Edit Profil / Sejarah / Visi-Misi Kampus</div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={profilForm.kunci} onChange={(e) => setProfilForm({ ...profilForm, kunci: e.target.value })} className="border rounded p-2 bg-white">
                    <option value="SEJARAH">SEJARAH</option><option value="VISI_MISI">VISI_MISI</option><option value="PROFIL">PROFIL</option>
                  </select>
                  <input placeholder="Judul Bagian" value={profilForm.label} onChange={(e) => setProfilForm({ ...profilForm, label: e.target.value })} className="border rounded p-2 bg-white" />
                </div>
                <textarea required rows={3} placeholder="Isi teks profil..." value={profilForm.isi} onChange={(e) => setProfilForm({ ...profilForm, isi: e.target.value })} className="w-full border rounded p-2 bg-white" />
                <button type="submit" className="bg-slate-800 text-white font-bold px-4 py-1.5 rounded cursor-pointer">Simpan Profil CMS</button>
              </form>

              <div className="font-bold">Kotak Pesan Publik ({(sistem.pesan_publik || []).length})</div>
              <div className="max-h-40 overflow-y-auto divide-y divide-slate-100">
                {(sistem.pesan_publik || []).map((p) => (
                  <div key={p.id_pesan} className="py-1.5"><b>{p.nama_pengirim}</b> ({p.kontak || '-'}): {p.isi_pesan}</div>
                ))}
              </div>
            </section>
          )}

          {caps.canAudit && (
            <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <form onSubmit={aktifkanPeriode} className="space-y-2 bg-amber-50 border border-amber-200 rounded-xl p-3">
                <div className="font-bold text-amber-950">Aktivasi Tahun Akademik Aktif</div>
                <div className="grid grid-cols-2 gap-2">
                  <input required placeholder="Kode (2026/2027)" value={taForm.kode_periode} onChange={(e) => setTaForm({ ...taForm, kode_periode: e.target.value })} className="border rounded p-2 bg-white" />
                  <input placeholder="Nama Periode" value={taForm.nama_periode} onChange={(e) => setTaForm({ ...taForm, nama_periode: e.target.value })} className="border rounded p-2 bg-white" />
                </div>
                <button type="submit" className="bg-amber-600 text-white font-bold px-4 py-1.5 rounded cursor-pointer">Set Periode Aktif</button>
              </form>

              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm">Log Audit Keamanan (Baca Saja)</h3>
                <input value={filterAudit} onChange={(e) => setFilterAudit(e.target.value)} placeholder="Filter aktor/modul..." className="border rounded px-2.5 py-1 w-40" />
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 font-mono text-[11px]">
                {(sistem.log_audit || [])
                  .filter((l) => !filterAudit || `${l.modul} ${l.aksi} ${l.aktor} ${l.kunci_data}`.toLowerCase().includes(filterAudit.toLowerCase()))
                  .map((l) => (
                    <div key={l.id_log} className="py-1.5">
                      <span className="text-emerald-700 font-bold">[{l.modul}:{l.aksi}]</span> {l.aktor} ({l.kelompok}) → {l.kunci_data}
                      <div className="text-slate-400">{l.waktu}</div>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* 6. RESET PIN (KHUSUS KETUA TU) */}
      {subTab === 'reset_pin' && caps.canResetPin && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-bold text-sm flex items-center gap-1.5"><KeyRound className="w-4 h-4 text-emerald-700" /> Manajemen Akun & Reset PIN</h3>
            <div className="flex flex-wrap items-center gap-2">
              <input value={pinResetVal} onChange={(e) => setPinResetVal(e.target.value)} placeholder="PIN Reset Baru" className="border rounded-lg px-3 py-1.5 w-32 font-mono" />
              <form onSubmit={cariAkun} className="flex gap-1.5">
                <input value={qAkun} onChange={(e) => setQAkun(e.target.value)} placeholder="Cari Username / Nama..." className="border rounded-lg px-3 py-1.5" />
                <button type="submit" className="bg-slate-800 text-white px-3 py-1.5 rounded-lg cursor-pointer"><Search className="w-3.5 h-3.5" /></button>
              </form>
            </div>
          </div>
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-100 border-y">
                  <th className="p-2">Kelompok</th><th className="p-2">Username</th><th className="p-2">Nama</th><th className="p-2">Scope</th><th className="p-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {akunList.map((a) => (
                  <tr key={a.id_pengguna}>
                    <td className="p-2 font-bold">{a.kelompok}</td>
                    <td className="p-2 font-mono">{a.username}</td>
                    <td className="p-2">{a.nama_lengkap}</td>
                    <td className="p-2">{a.prodi_scope || 'ALL'}</td>
                    <td className="p-2 text-right">
                      <button onClick={() => eksekusiResetPin(a.username)} className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-3 py-1 rounded cursor-pointer">
                        Reset PIN ke "{pinResetVal}"
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
