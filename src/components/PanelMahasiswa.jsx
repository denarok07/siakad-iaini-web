import { useCallback, useEffect, useState, useMemo } from 'react';
import { Printer, Plus, Trash2, Save, Camera, Sparkles, AlertTriangle, X } from 'lucide-react';
import { apiFetch } from '../api';
import LembarSuratResmi from './LembarSuratResmi';
import { exportCsv } from '../utils/exportCsv';
import { compressImageToDataUrl } from '../utils/imageCompress';

export default function PanelMahasiswa({ token, user, subTab }) {
  const nim = user.username;
  const [profil, setProfil] = useState(null);
  const [khsData, setKhsData] = useState({ items: [], mahasiswa: null, pejabat_ttd: null, ringkasan: null });
  const [modeDok, setModeDok] = useState('KHS'); // KHS | TRANSKRIP
  const [filterSem, setFilterSem] = useState('');
  const [editModal, setEditModal] = useState(false);

  const [krsData, setKrsData] = useState({ periode: '2026/2027', items: [], penawaran_mk: [], mahasiswa: null });
  const [absenData, setAbsenData] = useState({ kehadiran: [], catatan_kemahasiswaan: [] });
  const [rentangAbsen, setRentangAbsen] = useState('BULANAN'); // HARIAN | MINGGUAN | BULANAN
  const [sesiAbsen, setSesiAbsen] = useState('ALL'); // ALL | PAGI | SIANG
  const [msg, setMsg] = useState({ text: '', tab: '' });
  const [now] = useState(() => new Date());
  const [tanggalCetak] = useState(() => new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }));

  const notify = useCallback((m) => {
    setMsg({ text: m, tab: subTab });
    setTimeout(() => setMsg((current) => current.tab === subTab ? { text: '', tab: subTab } : current), 4500);
  }, [subTab]);

  const loadKhs = useCallback((mode, sem) => {
    const qs = mode === 'KHS' && sem ? `?semester=${encodeURIComponent(sem)}` : '';
    apiFetch(`/api/mahasiswa/${nim}/khs${qs}`, { token })
      .then((r) => {
        setKhsData(r);
        if (r.mahasiswa) setProfil(r.mahasiswa);
      })
      .catch((e) => notify(e.message));
  }, [nim, token, notify]);

  useEffect(() => {
    if (subTab === 'biodata') {
      apiFetch(`/api/mahasiswa/${nim}/profil`, { token }).then((r) => setProfil(r.profil || {})).catch((e) => notify(e.message));
    } else if (subTab === 'krs') {
      apiFetch(`/api/mahasiswa/${nim}/krs`, { token }).then(setKrsData).catch((e) => notify(e.message));
    } else if (subTab === 'khs') {
      loadKhs(modeDok, filterSem);
    } else if (subTab === 'kehadiran') {
      apiFetch(`/api/mahasiswa/${nim}/kehadiran`, { token }).then(setAbsenData).catch((e) => notify(e.message));
    }
  }, [subTab, nim, token, modeDok, filterSem, loadKhs, notify]);

  const handleUploadFoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 300, 0.78);
      setProfil((p) => ({ ...(p || {}), foto_url: dataUrl }));
      notify('Foto 3x4 dikompresi. Klik Simpan Perubahan untuk menyimpan ke database.');
    } catch (err) {
      notify(err.message);
    }
  };

  const simpanBiodata = async (e) => {
    e.preventDefault();
    try {
      const r = await apiFetch(`/api/mahasiswa/${nim}/profil`, { token, method: 'PUT', body: profil });
      setProfil(r.profil);
      setKhsData((prev) => ({ ...prev, mahasiswa: r.profil || prev.mahasiswa }));
      setEditModal(false);
      notify('Identitas & pas foto mahasiswa berhasil disimpan.');
    } catch (err) {
      notify(err.message);
    }
  };

  const muatPaketWajib = async () => {
    try {
      const r = await apiFetch(`/api/mahasiswa/${nim}/krs/muat-paket`, {
        token,
        method: 'POST',
        body: { kode_periode: krsData.periode }
      });
      const updated = await apiFetch(`/api/mahasiswa/${nim}/krs`, { token });
      setKrsData(updated);
      notify(r.message);
    } catch (err) {
      notify(err.message);
    }
  };

  const ambilMk = async (mk) => {
    try {
      await apiFetch(`/api/mahasiswa/${nim}/krs`, {
        token,
        method: 'POST',
        body: { kode_periode: krsData.periode, kode_mk: mk.kode_mk, nama_mk: mk.nama_mk, sks: mk.sks }
      });
      const updated = await apiFetch(`/api/mahasiswa/${nim}/krs`, { token });
      setKrsData(updated);
      notify(`MK ${mk.nama_mk} ditambahkan ke KRS.`);
    } catch (err) {
      notify(err.message);
    }
  };

  const hapusMk = async (id_detail) => {
    try {
      await apiFetch(`/api/mahasiswa/${nim}/krs/${id_detail}`, { token, method: 'DELETE' });
      const updated = await apiFetch(`/api/mahasiswa/${nim}/krs`, { token });
      setKrsData(updated);
    } catch (err) {
      notify(err.message);
    }
  };

  // Filter Kehadiran Harian / Mingguan / Bulanan + Pagi / Siang
  const absenFiltered = useMemo(() => {
    const batasHari = rentangAbsen === 'HARIAN' ? 1 : rentangAbsen === 'MINGGUAN' ? 7 : 31;
    return (absenData.kehadiran || []).filter((a) => {
      const sesi = String(a.sesi_waktu || '').toUpperCase();
      const isSiang = sesi.includes('SIANG') || sesi.includes('14') || sesi.includes('15');
      if (sesiAbsen === 'PAGI' && isSiang) return false;
      if (sesiAbsen === 'SIANG' && !isSiang) return false;
      if (!a.tanggal) return true;
      const diff = (now.getTime() - Date.parse(a.tanggal)) / (1000 * 60 * 60 * 24);
      return diff <= batasHari;
    });
  }, [absenData.kehadiran, rentangAbsen, sesiAbsen, now]);

  const statAbsen = useMemo(() => {
    const c = { H: 0, A: 0, I: 0, S: 0 };
    absenFiltered.forEach((a) => {
      const k = String(a.status_hadir || 'H').trim().toUpperCase()[0];
      if (c[k] !== undefined) c[k]++;
    });
    const total = c.H + c.A + c.I + c.S;
    const persen = total > 0 ? Math.round((c.H / total) * 100) : 100;
    return { ...c, total, persen, layakUas: total === 0 || persen >= 75 };
  }, [absenFiltered]);

  const ring = khsData.ringkasan || { total_sks: 0, total_ktn: 0, ip: 0, predikat: 'Cukup', jumlah_perbaikan: 0 };

  return (
    <div className="space-y-5">
      {msg.text && msg.tab === subTab && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 print:hidden">{msg.text}</div>}

      {/* 1. BIODATA */}
      {subTab === 'biodata' && profil && (
        <form onSubmit={simpanBiodata} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-lg font-bold">Biodata & Pas Foto 3x4 Mahasiswa</h2>
              <p className="text-xs text-slate-500">Data induk mahasiswa dan domisili pondok/asrama ma'had</p>
            </div>
            <button type="submit" className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-xs font-bold cursor-pointer">
              <Save className="w-4 h-4" /> Simpan Perubahan
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-6">
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div className="w-28 h-36 rounded-xl border-2 border-dashed border-emerald-400 bg-slate-50 overflow-hidden flex items-center justify-center">
                {profil.foto_url ? (
                  <img src={profil.foto_url} alt="Pas Foto 3x4" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[11px] text-slate-400 text-center px-2">Pas Foto 3x4</span>
                )}
              </div>
              <label className="flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg cursor-pointer hover:bg-emerald-100">
                <Camera className="w-3.5 h-3.5" /> Unggah Foto
                <input type="file" accept="image/*" onChange={handleUploadFoto} className="hidden" />
              </label>
            </div>

            <div className="flex-1 grid sm:grid-cols-3 gap-4 text-xs">
              <div><label className="text-slate-500">NIM</label><div className="font-bold text-sm">{profil.nim || nim}</div></div>
              <div><label className="text-slate-500">Nama Lengkap</label><div className="font-bold text-sm">{profil.nama_lengkap || user.nama}</div></div>
              <div><label className="text-slate-500">Prodi / Kelas / Smst</label><div className="font-bold text-sm">{profil.kode_prodi} • {profil.kelas || '-'} (Smst {profil.semester || '-'})</div></div>
              <div>
                <label className="text-slate-500 block mb-1">Tempat Lahir</label>
                <input value={profil.tempat_lahir || ''} onChange={(e) => setProfil({ ...profil, tempat_lahir: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" />
              </div>
              <div>
                <label className="text-slate-500 block mb-1">Tanggal Lahir</label>
                <input value={profil.tgl_lahir || ''} onChange={(e) => setProfil({ ...profil, tgl_lahir: e.target.value })} placeholder="YYYY-MM-DD" className="w-full border border-slate-300 rounded-lg px-3 py-1.5" />
              </div>
              <div>
                <label className="text-slate-500 block mb-1">No. HP / WhatsApp</label>
                <input value={profil.no_hp || ''} onChange={(e) => setProfil({ ...profil, no_hp: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" />
              </div>
              <div>
                <label className="text-slate-500 block mb-1">Pondok / Asrama</label>
                <input value={profil.pondok_asrama || ''} onChange={(e) => setProfil({ ...profil, pondok_asrama: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" />
              </div>
              <div>
                <label className="text-slate-500 block mb-1">Kamar</label>
                <input value={profil.kamar || ''} onChange={(e) => setProfil({ ...profil, kamar: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" />
              </div>
              <div>
                <label className="text-slate-500 block mb-1">Nama Ayah</label>
                <input value={profil.nama_ayah || ''} onChange={(e) => setProfil({ ...profil, nama_ayah: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" />
              </div>
              <div className="sm:col-span-3">
                <label className="text-slate-500 block mb-1">Alamat Lengkap</label>
                <input value={profil.alamat_lengkap || ''} onChange={(e) => setProfil({ ...profil, alamat_lengkap: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" />
              </div>
            </div>
          </div>
        </form>
      )}

      {/* 2. KRS PAKET WAJIB */}
      {subTab === 'krs' && (
        <div className="grid lg:grid-cols-3 gap-5">
          <section className="lg:col-span-2 space-y-3">
            <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 print:hidden">
              <div className="text-xs text-slate-600">
                Total SKS Paket: <b>{(krsData.items || []).reduce((a, b) => a + Number(b.sks || 0), 0)} SKS</b>
              </div>
              <div className="flex gap-2">
                <button onClick={muatPaketWajib} className="flex items-center gap-1 bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">
                  <Sparkles className="w-3.5 h-3.5" /> Muat Paket Wajib Semester Ini
                </button>
                <button onClick={() => window.print()} className="flex items-center gap-1 bg-emerald-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">
                  <Printer className="w-3.5 h-3.5" /> Cetak KRS
                </button>
              </div>
            </div>
            <LembarSuratResmi
              tipeKop="PRODI"
              kodeProdi={krsData.mahasiswa?.kode_prodi || user.prodiScope}
              judul="Kartu Rencana Studi (KRS)"
              subjudul={`Periode ${krsData.periode} (Paket Wajib Ma'had)`}
              nomorDokumen={`KRS-${nim}`}
            >

            <div className="grid grid-cols-2 gap-x-6 gap-y-1 bg-emerald-50/70 border border-emerald-200 rounded-lg p-3 text-xs">
              <div><b>Nama:</b> {krsData.mahasiswa?.nama_lengkap || user.nama}</div>
              <div><b>Prodi:</b> {krsData.mahasiswa?.kode_prodi || '-'}</div>
              <div><b>NIM:</b> {nim}</div>
              <div><b>Semester / Kelas:</b> {krsData.mahasiswa?.semester || '-'} / {krsData.mahasiswa?.kelas || '-'}</div>
            </div>

            <table className="tbl-booktabs text-xs">
              <thead>
                <tr>
                  <th className="text-center w-10">No</th>
                  <th>Kode MK</th>
                  <th>Nama Mata Kuliah</th>
                  <th className="text-center">SKS</th>
                  <th className="text-center">Status</th>
                  <th className="print:hidden"></th>
                </tr>
              </thead>
              <tbody>
                {krsData.items.length === 0 ? (
                  <tr><td colSpan={6} className="p-6 text-center text-slate-400">Klik "Muat Paket Wajib Semester Ini" untuk mengisi seluruh mata kuliah wajib.</td></tr>
                ) : krsData.items.map((item, idx) => (
                  <tr key={item.id_detail}>
                    <td className="text-center">{idx + 1}</td>
                    <td className="font-mono">{item.kode_mk}</td>
                    <td className="font-semibold">{item.nama_mk}</td>
                    <td className="text-center">{item.sks}</td>
                    <td className="text-center font-bold text-emerald-800">{item.status_krs}</td>
                    <td className="text-right print:hidden">
                      {item.status_krs !== 'DISETUJUI' && (
                        <button onClick={() => hapusMk(item.id_detail)} className="text-red-600 hover:text-red-800 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </LembarSuratResmi>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 print:hidden">
            <h3 className="font-bold text-sm">Katalog MK Prodi ({krsData.mahasiswa?.kode_prodi || user.prodiScope})</h3>
            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
              {krsData.penawaran_mk.map((mk) => {
                const taken = krsData.items.some((x) => x.kode_mk === mk.kode_mk);
                return (
                  <div key={mk.kode_mk} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-slate-800">{mk.nama_mk}</div>
                      <div className="text-slate-500">{mk.kode_mk} • {mk.sks} SKS • Smst {mk.semester_rekomendasi || '-'}</div>
                    </div>
                    <button disabled={taken} onClick={() => ambilMk(mk)} className="flex items-center gap-1 bg-emerald-700 disabled:bg-slate-300 text-white px-2.5 py-1 rounded-lg font-bold cursor-pointer">
                      <Plus className="w-3 h-3" /> {taken ? 'Ada' : 'Ambil'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* 3. KHS INSTAN & TRANSKRIP (PRATINJAU EDITABLE IDENTITAS + FOTO 3x4) */}
      {subTab === 'khs' && (
        <section className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div className="flex items-center gap-2">
              {['KHS', 'TRANSKRIP'].map((m) => (
                <button
                  key={m}
                  onClick={() => { setModeDok(m); loadKhs(m, filterSem); }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    modeDok === m ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {m === 'KHS' ? 'KHS Per Semester' : 'Transkrip Kumulatif'}
                </button>
              ))}
              {modeDok === 'KHS' && (
                <select
                  value={filterSem}
                  onChange={(e) => { setFilterSem(e.target.value); loadKhs('KHS', e.target.value); }}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                >
                  <option value="">Semua Semester</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              )}
            </div>

            <div className="flex gap-2">
              <button onClick={() => exportCsv(`${modeDok.toLowerCase()}-${nim}`, khsData.items || [])} className="border border-emerald-700 text-emerald-800 hover:bg-emerald-50 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer">
                Export CSV
              </button>
              <button onClick={() => window.print()} className="flex items-center gap-1.5 bg-emerald-800 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> Cetak Resmi
              </button>
            </div>
          </div>

          <LembarSuratResmi
            tipeKop="PRODI"
            kodeProdi={khsData.mahasiswa?.kode_prodi || user.prodiScope}
            judul={modeDok === 'TRANSKRIP' ? 'Transkrip Nilai Akademik' : 'Kartu Hasil Studi (KHS)'}
            subjudul={`NIM ${nim}`}
            nomorDokumen={`${modeDok}-${nim}`}
          >

          {/* Blok Identitas + Pas Foto 3x4 (Klik untuk Edit!) */}
          <div
            onClick={() => setEditModal(true)}
            title="Klik untuk melengkapi biodata & pas foto 3x4"
            className="flex flex-wrap sm:flex-nowrap items-center gap-4 bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 cursor-pointer transition"
          >
            <div className="w-16 h-22 rounded-lg border border-emerald-300 bg-white overflow-hidden flex items-center justify-center shrink-0">
              {profil?.foto_url ? (
                <img src={profil.foto_url} alt="Foto" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[10px] text-emerald-700 text-center px-1 font-semibold">[Klik Pas Foto]</span>
              )}
            </div>
            <div className="flex-1 grid sm:grid-cols-2 gap-x-6 gap-y-1 text-xs">
              <div><b>Nama:</b> {profil?.nama_lengkap || user.nama}</div>
              <div><b>Program Studi:</b> {profil?.kode_prodi || user.prodiScope || '-'}</div>
              <div><b>NIM:</b> {nim}</div>
              <div><b>Angkatan / Kelas:</b> {profil?.angkatan || '-'} / {profil?.kelas || '-'}</div>
              <div><b>TTL:</b> {profil?.tempat_lahir || <span className="text-amber-700 underline print:hidden">[Klik isi Tempat, Tgl Lahir]</span>} {profil?.tgl_lahir || ''}</div>
              <div><b>Asrama / Kamar:</b> {profil?.pondok_asrama ? `${profil.pondok_asrama} (${profil.kamar || '-'})` : <span className="text-amber-700 underline print:hidden">[Klik isi Asrama / Kamar]</span>}</div>
            </div>
          </div>

          <table className="tbl-booktabs text-xs">
            <thead>
              <tr>
                <th className="text-center w-8">No</th>
                <th className="text-center w-10">Smst</th>
                <th>Kode</th>
                <th>Nama Mata Kuliah</th>
                <th className="text-center">SKS</th>
                <th className="text-center">Nilai</th>
                <th className="text-center">Huruf</th>
                <th className="text-center">Bobot</th>
                <th className="text-center">KTN</th>
              </tr>
            </thead>
            <tbody>
              {khsData.items.length === 0 ? (
                <tr><td colSpan={9} className="p-8 text-center text-slate-400">Belum ada nilai yang dipublikasikan.</td></tr>
              ) : khsData.items.map((n, idx) => (
                <tr key={n.id_nilai || `${n.kode_mk}-${idx}`} className={n.wajib_perbaikan ? '!bg-red-50 text-red-900' : ''}>
                  <td className="text-center">{idx + 1}</td>
                  <td className="text-center">{n.semester}</td>
                  <td className="font-mono">{n.kode_mk}</td>
                  <td className="font-semibold">
                    {n.nama_mk}
                    {n.wajib_perbaikan && <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-200 text-red-900">Wajib Perbaikan</span>}
                  </td>
                  <td className="text-center">{n.sks}</td>
                  <td className="text-center">{Number(n.nilai_angka || 0).toFixed(2)}</td>
                  <td className="text-center font-bold">{n.nilai_huruf}</td>
                  <td className="text-center">{Number(n.bobot || 0).toFixed(2)}</td>
                  <td className="text-center">{Number(n.ktn || 0).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex flex-wrap justify-between gap-3 border-y-2 border-slate-800 bg-slate-50 px-4 py-2.5 text-xs">
            <span><b>Total SKS:</b> {ring.total_sks}</span>
            <span><b>Total KTN:</b> {Number(ring.total_ktn || 0).toFixed(2)}</span>
            <span><b>{modeDok === 'TRANSKRIP' ? 'IP Kumulatif (IPK)' : 'IP Semester (IPS)'}:</b> {Number(ring.ip || 0).toFixed(2)}</span>
            <span><b>Predikat:</b> {ring.predikat}</span>
          </div>

          {ring.jumlah_perbaikan > 0 && (
            <div className="text-[11px] text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              NB: Terdapat {ring.jumlah_perbaikan} mata kuliah bernilai &lt; 70,00 yang wajib mengikuti perbaikan (kecuali Tafsir al-Qur'an &amp; Bahasa Inggris).
            </div>
          )}

          {khsData.pejabat_ttd && (
            <div className="pt-3 flex justify-end text-xs text-slate-700">
              <div className="text-center space-y-1">
                <div>Parung - Bogor, {tanggalCetak}</div>
                <div className="font-semibold">{khsData.pejabat_ttd.jabatan_ttd}</div>
                {khsData.pejabat_ttd.qr_url && <img src={khsData.pejabat_ttd.qr_url} alt="QR TTD" className="w-16 h-16 mx-auto object-contain" />}
                <div className="font-bold text-slate-950 underline">{khsData.pejabat_ttd.nama_pejabat}</div>
                <div className="text-[11px]">NIDN/NIP: {khsData.pejabat_ttd.nidn_nip || '-'}</div>
              </div>
            </div>
          )}

          </LembarSuratResmi>
        </section>
      )}

      {/* Modal Quick-Edit Identitas & Pas Foto dari Klik Pratinjau KHS */}
      {editModal && profil && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 print:hidden">
          <form onSubmit={simpanBiodata} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex justify-between items-center font-bold text-sm border-b pb-2">
              <span>Lengkapi Identitas & Pas Foto 3x4</span>
              <button type="button" onClick={() => setEditModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-16 h-20 rounded border bg-slate-50 overflow-hidden flex items-center justify-center">
                {profil.foto_url ? <img src={profil.foto_url} alt="Foto" className="w-full h-full object-cover" /> : '3x4'}
              </div>
              <label className="bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold px-3 py-2 rounded-lg cursor-pointer">
                Pilih Pas Foto 3x4
                <input type="file" accept="image/*" onChange={handleUploadFoto} className="hidden" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Tempat Lahir" value={profil.tempat_lahir || ''} onChange={(e) => setProfil({ ...profil, tempat_lahir: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Tgl Lahir (YYYY-MM-DD)" value={profil.tgl_lahir || ''} onChange={(e) => setProfil({ ...profil, tgl_lahir: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Pondok / Asrama" value={profil.pondok_asrama || ''} onChange={(e) => setProfil({ ...profil, pondok_asrama: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Kamar" value={profil.kamar || ''} onChange={(e) => setProfil({ ...profil, kamar: e.target.value })} className="border rounded-lg p-2" />
            </div>
            <input placeholder="No. HP / WA" value={profil.no_hp || ''} onChange={(e) => setProfil({ ...profil, no_hp: e.target.value })} className="w-full border rounded-lg p-2" />
            <button type="submit" className="w-full bg-emerald-700 text-white font-bold py-2 rounded-lg cursor-pointer">Simpan Identitas</button>
          </form>
        </div>
      )}

      {/* 4. REKAP KEHADIRAN PAGI/SIANG (H/A/I/S) & PRESTASI/PELANGGARAN */}
      {subTab === 'kehadiran' && (
        <div className="space-y-5">
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-lg">Rekap Kehadiran Kuliah Pagi & Siang</h2>
                <p className="text-xs text-slate-500">Status UAS: <b className={statAbsen.layakUas ? 'text-emerald-700' : 'text-red-700'}>{statAbsen.persen}% ({statAbsen.layakUas ? 'Layak UAS ≥ 75%' : 'Di bawah batas 75%'})</b></p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                {['HARIAN', 'MINGGUAN', 'BULANAN'].map((r) => (
                  <button key={r} onClick={() => setRentangAbsen(r)} className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${rentangAbsen === r ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'}`}>{r}</button>
                ))}
                <select value={sesiAbsen} onChange={(e) => setSesiAbsen(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold">
                  <option value="ALL">Pagi & Siang</option>
                  <option value="PAGI">Kuliah Pagi</option>
                  <option value="SIANG">Kuliah Siang</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3 text-center text-xs">
              <div className="p-3 rounded-xl abs-H">Hadir (H): {statAbsen.H}</div>
              <div className="p-3 rounded-xl abs-A">Alfa (A): {statAbsen.A}</div>
              <div className="p-3 rounded-xl abs-I">Izin (I): {statAbsen.I}</div>
              <div className="p-3 rounded-xl abs-S">Sakit (S): {statAbsen.S}</div>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
              {absenFiltered.length === 0 ? (
                <div className="py-6 text-slate-400 text-center">Belum ada log kehadiran pada rentang & sesi ini.</div>
              ) : absenFiltered.map((a) => {
                const kode = String(a.status_hadir || 'H').toUpperCase()[0];
                return (
                  <div key={a.id_absen} className="py-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-800">{a.nama_mk} ({a.kelas})</div>
                      <div className="text-slate-500">{a.tanggal} • Sesi {a.sesi_waktu || 'PAGI'}</div>
                    </div>
                    <span className={`px-3 py-1 rounded-full abs-${kode}`}>{a.status_hadir}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid md:grid-cols-2 gap-5 text-xs">
            <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
              <h3 className="font-bold text-sm text-emerald-800">Rekap Prestasi & Keaktifan</h3>
              {absenData.catatan_kemahasiswaan.filter((c) => c.jenis !== 'PELANGGARAN').length === 0 ? (
                <div className="py-4 text-slate-400">Belum ada catatan prestasi/keaktifan.</div>
              ) : absenData.catatan_kemahasiswaan.filter((c) => c.jenis !== 'PELANGGARAN').map((c) => (
                <div key={c.id_catatan} className="py-2 border-b border-slate-100 flex justify-between">
                  <div><b>{c.judul}</b> <span className="text-slate-400">({c.tanggal})</span></div>
                  <span className="font-bold text-emerald-700">+{c.poin} poin</span>
                </div>
              ))}
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
              <h3 className="font-bold text-sm text-red-800">Rekap Catatan Pelanggaran</h3>
              {absenData.catatan_kemahasiswaan.filter((c) => c.jenis === 'PELANGGARAN').length === 0 ? (
                <div className="py-4 text-slate-400">Tidak ada catatan pelanggaran (bersih).</div>
              ) : absenData.catatan_kemahasiswaan.filter((c) => c.jenis === 'PELANGGARAN').map((c) => (
                <div key={c.id_catatan} className="py-2 border-b border-slate-100 flex justify-between">
                  <div><b>{c.judul}</b> <span className="text-slate-400">({c.tanggal})</span></div>
                  <span className="font-bold text-red-700">{c.poin} poin</span>
                </div>
              ))}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}


