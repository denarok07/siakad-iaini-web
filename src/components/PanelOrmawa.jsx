import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Save, Plus, Trash2, Printer, Search, ExternalLink, Upload, Award, RefreshCw
} from 'lucide-react';
import { apiFetch } from '../api';
import { exportCsv } from '../utils/exportCsv';

const fmtRp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

export default function PanelOrmawa({ token, subTab }) {
  const [data, setData] = useState({
    kode_unit: '',
    profil: {},
    ringkasan: {},
    kegiatan: [],
    anggota: [],
    kas: [],
    arsip: [],
    inventaris: [],
    sertifikat: []
  });

  const [profilForm, setProfilForm] = useState({ nama_organisasi: '', nama_pembina: '', periode: '2026/2027', nomor_sk: '', file_sk_url: '' });
  const [kegForm, setKegForm] = useState(() => ({ nama_kegiatan: '', tgl_mulai: new Date().toISOString().slice(0, 10), tgl_selesai: '', kode_ruang: '', jam_mulai: '08:00', jam_selesai: '12:00', anggaran: 0, proposal_url: '' }));
  const [angForm, setAngForm] = useState({ nim: '', nama_mahasiswa: '', jabatan: '', periode: '2026/2027' });
  const [qAnggota, setQAnggota] = useState('');
  const [kasForm, setKasForm] = useState(() => ({ tanggal: new Date().toISOString().slice(0, 10), jenis: 'MASUK', nominal: '', uraian: '', bukti_url: '' }));
  const [arsipForm, setArsipForm] = useState({ kategori: 'SURAT_INTERNAL', nomor_dokumen: '', judul: '', file_url: '' });
  const [invForm, setInvForm] = useState({ nama_barang: '', jumlah: 1, kondisi: 'BAIK', lokasi: 'Sekretariat', penanggung_jawab: '' });
  const [sertForm, setSertForm] = useState(() => ({
    nama_kegiatan: '', nama_peserta: '', peran: 'PESERTA',
    tanggal_kegiatan: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    nama_ketua: '', nama_sekretaris: ''
  }));
  const [activeSert, setActiveSert] = useState(null);
  const [msg, setMsg] = useState('');

  const notify = useCallback((m) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 4500);
  }, []);

  const loadData = useCallback(() => {
    apiFetch('/api/ormawa/dashboard', { token })
      .then((r) => {
        setData(r);
        if (r.profil) {
          setProfilForm({
            nama_organisasi: r.profil.nama_organisasi || r.kode_unit || '',
            nama_pembina: r.profil.nama_pembina || '',
            periode: r.profil.periode || '2026/2027',
            nomor_sk: r.profil.nomor_sk || '',
            file_sk_url: r.profil.file_sk_url || ''
          });
        }
      })
      .catch((e) => notify(e.message));
  }, [token, notify]);

  useEffect(() => { loadData(); }, [loadData]);

  const anggotaFiltered = useMemo(() => {
    const q = qAnggota.trim().toLowerCase();
    if (!q) return data.anggota || [];
    return (data.anggota || []).filter((a) => `${a.nim} ${a.nama_mahasiswa} ${a.jabatan} ${a.status}`.toLowerCase().includes(q));
  }, [data.anggota, qAnggota]);

  const simpanProfil = async (e) => {
    e.preventDefault();
    try {
      const r = await apiFetch('/api/ormawa/profil', { token, method: 'PUT', body: profilForm });
      notify(r.message);
      loadData();
    } catch (err) { notify(err.message); }
  };

  const ajukanProker = async (e) => {
    e.preventDefault();
    try {
      const r = await apiFetch('/api/ormawa/kegiatan', { token, method: 'POST', body: kegForm });
      setKegForm({ ...kegForm, nama_kegiatan: '', proposal_url: '' });
      notify(r.message);
      loadData();
    } catch (err) { notify(err.message); }
  };

  const updateLpj = async (k) => {
    const url = window.prompt(`Tempel tautan file LPJ (Google Drive/PDF) untuk "${k.nama_kegiatan}":`, k.lpj_url || '');
    if (!url) return;
    try {
      const r = await apiFetch(`/api/ormawa/kegiatan/${k.id_kegiatan}/lpj`, { token, method: 'PATCH', body: { lpj_url: url } });
      notify(r.message);
      loadData();
    } catch (err) { notify(err.message); }
  };

  const tambahAnggota = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/ormawa/anggota', { token, method: 'POST', body: angForm });
      setAngForm({ ...angForm, nim: '', nama_mahasiswa: '', jabatan: '' });
      notify('Pengurus baru ditambahkan.');
      loadData();
    } catch (err) { notify(err.message); }
  };

  const toggleStatusAnggota = async (a) => {
    const next = a.status === 'AKTIF' ? 'DEMISIONER' : 'AKTIF';
    try {
      await apiFetch(`/api/ormawa/anggota/${a.id_anggota}`, { token, method: 'PATCH', body: { status: next } });
      loadData();
    } catch (err) { notify(err.message); }
  };

  const hapusAnggota = async (id) => {
    if (!window.confirm('Hapus pengurus ini dari struktur ORMAWA?')) return;
    try {
      await apiFetch(`/api/ormawa/anggota/${id}`, { token, method: 'DELETE' });
      loadData();
    } catch (err) { notify(err.message); }
  };

  const catatKas = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/ormawa/kas', { token, method: 'POST', body: kasForm });
      setKasForm({ ...kasForm, nominal: '', uraian: '', bukti_url: '' });
      notify('Transaksi kas tercatat.');
      loadData();
    } catch (err) { notify(err.message); }
  };

  const simpanArsip = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/ormawa/arsip', { token, method: 'POST', body: arsipForm });
      setArsipForm({ ...arsipForm, nomor_dokumen: '', judul: '', file_url: '' });
      notify('Arsip dokumen internal disimpan.');
      loadData();
    } catch (err) { notify(err.message); }
  };

  const simpanInv = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/ormawa/inventaris', { token, method: 'POST', body: invForm });
      setInvForm({ ...invForm, nama_barang: '', penanggung_jawab: '' });
      notify('Aset inventaris dicatat.');
      loadData();
    } catch (err) { notify(err.message); }
  };

  const hapusInv = async (id) => {
    if (!window.confirm('Hapus aset inventaris ini?')) return;
    try {
      await apiFetch(`/api/ormawa/inventaris/${id}`, { token, method: 'DELETE' });
      loadData();
    } catch (err) { notify(err.message); }
  };

  const terbitkanSertifikat = async (e) => {
    e.preventDefault();
    try {
      const r = await apiFetch('/api/ormawa/sertifikat', { token, method: 'POST', body: sertForm });
      setActiveSert(r.item);
      notify(`E-Sertifikat ${r.item?.kode_registrasi} diterbitkan. Klik Cetak PDF Landscape.`);
      loadData();
    } catch (err) { notify(err.message); }
  };

  const r = data.ringkasan || {};

  return (
    <div className="space-y-5 text-xs">
      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800 print:hidden">{msg}</div>}

      {/* MODUL 1: RINGKASAN KPI & PROFIL SK */}
      {subTab === 'ormawa_dash' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] text-slate-500 uppercase">Unit ORMAWA Aktif</div>
              <div className="text-lg font-extrabold text-emerald-900">{data.kode_unit || '-'}</div>
              <div className="text-[11px] text-amber-700 font-semibold">Terisolasi • Tanpa Kop Resmi</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] text-slate-500 uppercase">Saldo Kas Terbatas</div>
              <div className="text-lg font-extrabold text-emerald-800">{fmtRp(r.saldo_kas)}</div>
              <div className="text-[11px] text-slate-500">Masuk {fmtRp(r.total_masuk)} • Keluar {fmtRp(r.total_keluar)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] text-slate-500 uppercase">Pengurus Aktif</div>
              <div className="text-lg font-extrabold text-slate-900">{r.anggota_aktif || 0} Orang</div>
              <div className="text-[11px] text-slate-500">Struktur Kepengurusan</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] text-slate-500 uppercase">Proker & Inventaris</div>
              <div className="text-lg font-extrabold text-slate-900">{r.total_proker || 0} Proker</div>
              <div className="text-[11px] text-slate-500">Arsip: {r.total_arsip || 0} • Aset: {r.total_aset || 0}</div>
            </div>
          </div>

          <form onSubmit={simpanProfil} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="font-bold text-base">Profil Organisasi & SK Kepengurusan</h2>
                <p className="text-slate-500">Identitas internal ORMAWA untuk administrasi dan penerbitan E-Sertifikat</p>
              </div>
              <button type="submit" className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 rounded-lg cursor-pointer">
                <Save className="w-4 h-4" /> Simpan Profil & SK
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Nama Lengkap Organisasi</label>
                <input required value={profilForm.nama_organisasi} onChange={(e) => setProfilForm({ ...profilForm, nama_organisasi: e.target.value })} className="w-full border rounded-lg p-2" />
              </div>
              <div>
                <label className="block font-bold mb-1">Periode Kepengurusan</label>
                <input value={profilForm.periode} onChange={(e) => setProfilForm({ ...profilForm, periode: e.target.value })} className="w-full border rounded-lg p-2" />
              </div>
              <div>
                <label className="block font-bold mb-1">Nama Dosen Pembina</label>
                <input value={profilForm.nama_pembina} onChange={(e) => setProfilForm({ ...profilForm, nama_pembina: e.target.value })} className="w-full border rounded-lg p-2" />
              </div>
              <div>
                <label className="block font-bold mb-1">Nomor SK Kepengurusan</label>
                <input value={profilForm.nomor_sk} onChange={(e) => setProfilForm({ ...profilForm, nomor_sk: e.target.value })} className="w-full border rounded-lg p-2" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold mb-1">Tautan File SK Kepengurusan (Google Drive)</label>
                <input value={profilForm.file_sk_url} onChange={(e) => setProfilForm({ ...profilForm, file_sk_url: e.target.value })} placeholder="https://drive.google.com/..." className="w-full border rounded-lg p-2" />
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MODUL 2: PROKER, PROPOSAL & LPJ (ANTI-BENTROK RUANG) */}
      {subTab === 'ormawa_proker' && (
        <div className="space-y-5">
          <form onSubmit={ajukanProker} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h2 className="font-bold text-base">Pengajuan Program Kerja, Proposal & Peminjaman Ruang (Anti-Bentrok)</h2>
            <div className="grid sm:grid-cols-3 gap-2.5">
              <input required placeholder="Nama Kegiatan / Program Kerja *" value={kegForm.nama_kegiatan} onChange={(e) => setKegForm({ ...kegForm, nama_kegiatan: e.target.value })} className="border rounded-lg p-2" />
              <input required type="date" value={kegForm.tgl_mulai} onChange={(e) => setKegForm({ ...kegForm, tgl_mulai: e.target.value })} className="border rounded-lg p-2" />
              <input type="date" value={kegForm.tgl_selesai} onChange={(e) => setKegForm({ ...kegForm, tgl_selesai: e.target.value })} className="border rounded-lg p-2" />
            </div>
            <div className="grid sm:grid-cols-4 gap-2.5">
              <input placeholder="Ruang Kampus (mis. AULA / R.101)" value={kegForm.kode_ruang} onChange={(e) => setKegForm({ ...kegForm, kode_ruang: e.target.value })} className="border rounded-lg p-2" />
              <div className="flex gap-1">
                <input value={kegForm.jam_mulai} onChange={(e) => setKegForm({ ...kegForm, jam_mulai: e.target.value })} className="w-1/2 border rounded-lg p-2" />
                <input value={kegForm.jam_selesai} onChange={(e) => setKegForm({ ...kegForm, jam_selesai: e.target.value })} className="w-1/2 border rounded-lg p-2" />
              </div>
              <input type="number" placeholder="Estimasi Anggaran (Rp)" value={kegForm.anggaran} onChange={(e) => setKegForm({ ...kegForm, anggaran: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Tautan Proposal (Drive)" value={kegForm.proposal_url} onChange={(e) => setKegForm({ ...kegForm, proposal_url: e.target.value })} className="border rounded-lg p-2" />
            </div>
            <button type="submit" className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 rounded-lg cursor-pointer">
              Ajukan Proker & Cek Ketersediaan Ruang
            </button>
          </form>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h3 className="font-bold text-sm">Daftar Program Kerja & Laporan Pertanggungjawaban (LPJ)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-100 border-y">
                    <th className="p-2">Kegiatan</th>
                    <th className="p-2">Tanggal & Ruang</th>
                    <th className="p-2">Anggaran</th>
                    <th className="p-2">Berkas</th>
                    <th className="p-2">Status</th>
                    <th className="p-2 text-right">Aksi LPJ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.kegiatan.length === 0 ? (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-400">Belum ada program kerja tercatat.</td></tr>
                  ) : data.kegiatan.map((k) => (
                    <tr key={k.id_kegiatan}>
                      <td className="p-2 font-bold">{k.nama_kegiatan}</td>
                      <td className="p-2">{k.tgl_mulai} • Ruang {k.kode_ruang || '-'} ({k.jam_mulai || ''}-{k.jam_selesai || ''})</td>
                      <td className="p-2">{fmtRp(k.anggaran)}</td>
                      <td className="p-2 space-x-2">
                        {k.proposal_url ? <a href={k.proposal_url} target="_blank" rel="noreferrer" className="text-emerald-700 font-bold underline">Proposal</a> : '-'}
                        <span>|</span>
                        {k.lpj_url ? <a href={k.lpj_url} target="_blank" rel="noreferrer" className="text-sky-700 font-bold underline">LPJ</a> : <span className="text-slate-400">Belum</span>}
                      </td>
                      <td className="p-2"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold">{k.status}</span></td>
                      <td className="p-2 text-right">
                        <button onClick={() => updateLpj(k)} className="inline-flex items-center gap-1 border border-emerald-700 text-emerald-800 px-2.5 py-1 rounded font-bold cursor-pointer">
                          <Upload className="w-3 h-3" /> Unggah LPJ
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* MODUL 3: PENGURUS & ANGGOTA AKTIF/DEMISIONER */}
      {subTab === 'ormawa_anggota' && (
        <div className="space-y-5">
          <form onSubmit={tambahAnggota} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h2 className="font-bold text-base">Tambah Pengurus / Anggota ORMAWA</h2>
            <div className="grid sm:grid-cols-4 gap-2.5">
              <input required placeholder="NIM *" value={angForm.nim} onChange={(e) => setAngForm({ ...angForm, nim: e.target.value })} className="border rounded-lg p-2" />
              <input required placeholder="Nama Lengkap *" value={angForm.nama_mahasiswa} onChange={(e) => setAngForm({ ...angForm, nama_mahasiswa: e.target.value })} className="border rounded-lg p-2" />
              <input required placeholder="Jabatan / Divisi *" value={angForm.jabatan} onChange={(e) => setAngForm({ ...angForm, jabatan: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Periode" value={angForm.periode} onChange={(e) => setAngForm({ ...angForm, periode: e.target.value })} className="border rounded-lg p-2" />
            </div>
            <button type="submit" className="inline-flex items-center gap-1.5 bg-emerald-700 text-white font-bold px-4 py-2 rounded-lg cursor-pointer">
              <Plus className="w-4 h-4" /> Tambah Pengurus
            </button>
          </form>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm">Struktur Pengurus ({anggotaFiltered.length})</h3>
                <button type="button" onClick={() => exportCsv(`pengurus-${data.kode_unit}`, data.anggota)} className="border px-2.5 py-1 rounded font-semibold cursor-pointer">Export CSV</button>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input value={qAnggota} onChange={(e) => setQAnggota(e.target.value)} placeholder="Cari NIM / Nama / Jabatan..." className="border rounded-lg pl-8 pr-3 py-1.5 w-52" />
              </div>
            </div>
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-100 border-y">
                  <th className="p-2">NIM</th><th className="p-2">Nama</th><th className="p-2">Jabatan</th><th className="p-2">Periode</th><th className="p-2">Status</th><th className="p-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {anggotaFiltered.map((a) => (
                  <tr key={a.id_anggota}>
                    <td className="p-2 font-mono">{a.nim}</td>
                    <td className="p-2 font-bold">{a.nama_mahasiswa}</td>
                    <td className="p-2">{a.jabatan}</td>
                    <td className="p-2">{a.periode}</td>
                    <td className="p-2">
                      <span className={`px-2 py-0.5 rounded font-bold ${a.status === 'AKTIF' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>{a.status || 'AKTIF'}</span>
                    </td>
                    <td className="p-2 text-right space-x-1.5">
                      <button onClick={() => toggleStatusAnggota(a)} title="Ubah Aktif/Demisioner" className="inline-flex items-center gap-1 border px-2 py-1 rounded cursor-pointer"><RefreshCw className="w-3 h-3" /> Status</button>
                      <button onClick={() => hapusAnggota(a.id_anggota)} className="text-red-600 hover:text-red-800 p-1 cursor-pointer"><Trash2 className="w-3.5 h-3.5 inline" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* MODUL 4: BUKU KAS TERBATAS */}
      {subTab === 'ormawa_kas' && (
        <div className="space-y-5">
          <form onSubmit={catatKas} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h2 className="font-bold text-base">Catat Mutasi Buku Kas ORMAWA</h2>
            <div className="grid sm:grid-cols-4 gap-2.5">
              <select value={kasForm.jenis} onChange={(e) => setKasForm({ ...kasForm, jenis: e.target.value })} className="border rounded-lg p-2 bg-white font-bold">
                <option value="MASUK">KAS MASUK</option>
                <option value="KELUAR">KAS KELUAR</option>
              </select>
              <input required type="number" placeholder="Nominal (Rp) *" value={kasForm.nominal} onChange={(e) => setKasForm({ ...kasForm, nominal: e.target.value })} className="border rounded-lg p-2" />
              <input type="date" value={kasForm.tanggal} onChange={(e) => setKasForm({ ...kasForm, tanggal: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Tautan Nota Drive" value={kasForm.bukti_url} onChange={(e) => setKasForm({ ...kasForm, bukti_url: e.target.value })} className="border rounded-lg p-2" />
            </div>
            <input required placeholder="Uraian Transaksi *" value={kasForm.uraian} onChange={(e) => setKasForm({ ...kasForm, uraian: e.target.value })} className="w-full border rounded-lg p-2" />
            <button type="submit" className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-4 py-2 rounded-lg cursor-pointer">Simpan Mutasi Kas</button>
          </form>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div className="space-x-3">
                <span className="font-bold text-emerald-700">Masuk: {fmtRp(r.total_masuk)}</span>
                <span className="font-bold text-red-700">Keluar: {fmtRp(r.total_keluar)}</span>
                <span className="font-extrabold text-slate-900">Saldo Akhir: {fmtRp(r.saldo_kas)}</span>
              </div>
              <button type="button" onClick={() => exportCsv(`kas-${data.kode_unit}`, data.kas)} className="border px-3 py-1 rounded-lg font-semibold cursor-pointer">Export CSV</button>
            </div>
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-100 border-y"><th className="p-2">Tanggal</th><th className="p-2">Jenis</th><th className="p-2">Uraian</th><th className="p-2">Nominal</th><th className="p-2">Nota</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.kas.map((k) => (
                  <tr key={k.id_kas}>
                    <td className="p-2">{k.tanggal}</td>
                    <td className="p-2"><span className={`px-2 py-0.5 rounded font-bold ${k.jenis === 'MASUK' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{k.jenis}</span></td>
                    <td className="p-2 font-semibold">{k.uraian}</td>
                    <td className="p-2 font-bold">{fmtRp(k.nominal)}</td>
                    <td className="p-2">{k.bukti_url ? <a href={k.bukti_url} target="_blank" rel="noreferrer" className="text-emerald-700 underline">Nota</a> : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* MODUL 5: ARSIP DOKUMEN INTERNAL & INVENTARIS ASET */}
      {subTab === 'ormawa_arsip' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="font-bold text-sm">Arsip Dokumen Internal ORMAWA (Drive)</h2>
            <form onSubmit={simpanArsip} className="space-y-2 bg-slate-50 p-3 rounded-xl border">
              <div className="grid grid-cols-2 gap-2">
                <select value={arsipForm.kategori} onChange={(e) => setArsipForm({ ...arsipForm, kategori: e.target.value })} className="border rounded p-2 bg-white">
                  <option>SURAT_INTERNAL</option><option>SK_PANITIA</option><option>NOTULENSI_RAPAT</option><option>DOKUMENTASI</option>
                </select>
                <input placeholder="Nomor Dokumen" value={arsipForm.nomor_dokumen} onChange={(e) => setArsipForm({ ...arsipForm, nomor_dokumen: e.target.value })} className="border rounded p-2 bg-white" />
              </div>
              <input required placeholder="Judul Dokumen *" value={arsipForm.judul} onChange={(e) => setArsipForm({ ...arsipForm, judul: e.target.value })} className="w-full border rounded p-2 bg-white" />
              <input required placeholder="Tautan File Drive *" value={arsipForm.file_url} onChange={(e) => setArsipForm({ ...arsipForm, file_url: e.target.value })} className="w-full border rounded p-2 bg-white" />
              <button type="submit" className="bg-emerald-700 text-white font-bold px-4 py-1.5 rounded cursor-pointer">Simpan Arsip</button>
            </form>
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {data.arsip.map((a) => (
                <div key={a.id_arsip} className="py-2 flex justify-between items-center gap-2">
                  <div>
                    <div className="font-bold">[{a.kategori}] {a.judul}</div>
                    <div className="text-slate-500">{a.nomor_dokumen} • {a.tanggal}</div>
                  </div>
                  <a href={a.file_url} target="_blank" rel="noreferrer" className="text-emerald-700 font-bold inline-flex items-center gap-1"><ExternalLink className="w-3 h-3" /> Buka</a>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="font-bold text-sm">Inventaris Aset & Perlengkapan Sekretariat</h2>
            <form onSubmit={simpanInv} className="space-y-2 bg-slate-50 p-3 rounded-xl border">
              <div className="grid grid-cols-3 gap-2">
                <input required placeholder="Nama Barang *" value={invForm.nama_barang} onChange={(e) => setInvForm({ ...invForm, nama_barang: e.target.value })} className="col-span-2 border rounded p-2 bg-white" />
                <input type="number" min="1" value={invForm.jumlah} onChange={(e) => setInvForm({ ...invForm, jumlah: e.target.value })} className="border rounded p-2 bg-white" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select value={invForm.kondisi} onChange={(e) => setInvForm({ ...invForm, kondisi: e.target.value })} className="border rounded p-2 bg-white">
                  <option>BAIK</option><option>PERLU_PERBAIKAN</option><option>RUSAK</option>
                </select>
                <input placeholder="Lokasi" value={invForm.lokasi} onChange={(e) => setInvForm({ ...invForm, lokasi: e.target.value })} className="border rounded p-2 bg-white" />
                <input placeholder="Penanggung Jawab" value={invForm.penanggung_jawab} onChange={(e) => setInvForm({ ...invForm, penanggung_jawab: e.target.value })} className="border rounded p-2 bg-white" />
              </div>
              <button type="submit" className="bg-amber-500 text-white font-bold px-4 py-1.5 rounded cursor-pointer">Catat Inventaris</button>
            </form>
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {data.inventaris.map((inv) => (
                <div key={inv.id_inventaris} className="py-2 flex justify-between items-center">
                  <div>
                    <div className="font-bold">{inv.nama_barang} ({inv.jumlah} unit)</div>
                    <div className="text-slate-500">{inv.kondisi} • {inv.lokasi} • PJ: {inv.penanggung_jawab || '-'}</div>
                  </div>
                  <button onClick={() => hapusInv(inv.id_inventaris)} className="text-red-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* MODUL 6: GENERATOR E-SERTIFIKAT LANDSCAPE (TANPA KOP LEMBAGA/PRODI) */}
      {subTab === 'ormawa_sertifikat' && (
        <div className="space-y-5">
          <form onSubmit={terbitkanSertifikat} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3 print:hidden">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div>
                <h2 className="font-bold text-base flex items-center gap-2"><Award className="w-4 h-4 text-amber-500" /> Generator E-Sertifikat Kegiatan ORMAWA (Landscape • Tanpa Kop Resmi)</h2>
                <p className="text-slate-500">Menerbitkan piagam bernomor registrasi internal ORMAWA siap cetak A4 Landscape</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => exportCsv(`sertifikat-${data.kode_unit}`, data.sertifikat)} className="border px-3 py-2 rounded-lg font-semibold cursor-pointer">Export Log CSV</button>
                <button type="submit" className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 rounded-lg cursor-pointer">Terbitkan & Pratinjau</button>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input required placeholder="Nama Kegiatan *" value={sertForm.nama_kegiatan} onChange={(e) => setSertForm({ ...sertForm, nama_kegiatan: e.target.value })} className="border rounded-lg p-2" />
              <input required placeholder="Nama Lengkap Penerima *" value={sertForm.nama_peserta} onChange={(e) => setSertForm({ ...sertForm, nama_peserta: e.target.value })} className="border rounded-lg p-2" />
            </div>
            <div className="grid sm:grid-cols-4 gap-2.5">
              <select value={sertForm.peran} onChange={(e) => setSertForm({ ...sertForm, peran: e.target.value })} className="border rounded-lg p-2 bg-white font-bold">
                <option>PESERTA</option><option>PANITIA</option><option>NARASUMBER</option><option>MODERATOR</option>
              </select>
              <input placeholder="Tanggal Kegiatan" value={sertForm.tanggal_kegiatan} onChange={(e) => setSertForm({ ...sertForm, tanggal_kegiatan: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Nama Ketua Umum ORMAWA" value={sertForm.nama_ketua} onChange={(e) => setSertForm({ ...sertForm, nama_ketua: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Nama Ketua / Sekr. Panitia" value={sertForm.nama_sekretaris} onChange={(e) => setSertForm({ ...sertForm, nama_sekretaris: e.target.value })} className="border rounded-lg p-2" />
            </div>
          </form>

          {/* PRATINJAU PIAGAM E-SERTIFIKAT (IDENTITAS INTERNAL ORMAWA SAJA) */}
          {activeSert && (
            <section className="space-y-3">
              <div className="flex justify-end print:hidden">
                <button onClick={() => window.print()} className="flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-bold px-4 py-2 rounded-xl cursor-pointer">
                  <Printer className="w-4 h-4" /> Cetak PDF A4 Landscape
                </button>
              </div>
              <div className="cert-landscape bg-white rounded-2xl border-8 border-double border-emerald-900 p-10 text-center space-y-5 shadow-md">
                <div className="text-xs font-extrabold tracking-[0.25em] uppercase text-emerald-800">
                  {profilForm.nama_organisasi || data.kode_unit} • PERIODE {profilForm.periode || '2026/2027'}
                </div>
                <div className="space-y-1">
                  <h1 className="text-4xl font-black tracking-widest text-emerald-950">SERTIFIKAT</h1>
                  <div className="font-mono text-xs text-amber-700 font-bold">No. Registrasi Internal: {activeSert.kode_registrasi}</div>
                </div>
                <div className="text-sm text-slate-600">Diberikan dengan bangga kepada:</div>
                <div className="text-3xl font-extrabold text-slate-950 border-b-2 border-amber-400 inline-block px-8 pb-1">
                  {activeSert.nama_peserta}
                </div>
                <div className="text-sm text-slate-700 max-w-2xl mx-auto leading-relaxed">
                  Atas partisipasi dan kontribusinya sebagai <b className="text-emerald-900 uppercase">{activeSert.peran}</b> dalam kegiatan{' '}
                  <b>"{activeSert.nama_kegiatan}"</b> yang diselenggarakan pada tanggal <b>{activeSert.tanggal_kegiatan}</b>.
                </div>
                <div className="grid grid-cols-2 gap-10 pt-8 max-w-xl mx-auto text-xs">
                  <div className="space-y-10">
                    <div className="font-semibold">Ketua Umum {data.kode_unit}</div>
                    <div className="font-bold underline">{activeSert.nama_ketua || '_______________________'}</div>
                  </div>
                  <div className="space-y-10">
                    <div className="font-semibold">Ketua / Sekretaris Panitia</div>
                    <div className="font-bold underline">{activeSert.nama_sekretaris || '_______________________'}</div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* RIWAYAT SERTIFIKAT */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2 print:hidden">
            <h3 className="font-bold text-sm">Riwayat E-Sertifikat Diterbitkan ({data.sertifikat.length})</h3>
            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
              {data.sertifikat.map((s) => (
                <div key={s.kode_registrasi} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-emerald-800 font-bold mr-2">{s.kode_registrasi}</span>
                    <b>{s.nama_peserta}</b> ({s.peran}) — {s.nama_kegiatan}
                  </div>
                  <button onClick={() => setActiveSert(s)} className="border px-2.5 py-1 rounded font-bold cursor-pointer">Pratinjau</button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

