import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Save, FileUp, Camera, ClipboardPaste } from 'lucide-react';
import { apiFetch } from '../api';
import { exportCsv } from '../utils/exportCsv';
import { compressImageToDataUrl } from '../utils/imageCompress';

function previewHurufIaini(val) {
  if (val === '' || val === null || val === undefined) return '-';
  const n = Number(val);
  if (n >= 95) return 'A+';
  if (n >= 90) return 'A';
  if (n >= 85) return 'A-';
  if (n >= 80) return 'B+';
  if (n >= 75) return 'B';
  if (n >= 70) return 'B-';
  if (n >= 65) return 'C+';
  if (n >= 60) return 'C';
  if (n >= 55) return 'C-';
  if (n >= 50) return 'D+';
  if (n >= 40) return 'D';
  return 'E';
}

export default function PanelDosen({ token, user, subTab }) {
  const [dash, setDash] = useState({ profil: null, jadwal_ampuan: [], jurnal: [], arsip: [], mahasiswa_pa: [], periode: '2026/2027' });
  const [profilForm, setProfilForm] = useState({});
  const [selectedJadwal, setSelectedJadwal] = useState(null);
  const [peserta, setPeserta] = useState([]);
  const [sesiWaktu, setSesiWaktu] = useState('PAGI');
  const [materi, setMateri] = useState('');
  const [presensiMap, setPresensiMap] = useState({});
  const [nilaiMap, setNilaiMap] = useState({});
  const [pasteText, setPasteText] = useState('');
  const [arsipForm, setArsipForm] = useState({ jenis_dokumen: 'RPS', kode_mk: '', kelas: '', semester: '1', judul_dokumen: '', file_url: '' });
  const [info, setInfo] = useState('');

  const loadDash = useCallback(() => {
    apiFetch('/api/dosen/dashboard', { token })
      .then((r) => {
        setDash(r);
        if (r.profil) setProfilForm(r.profil);
        if (r.jadwal_ampuan?.[0]) {
          setSelectedJadwal((prev) => prev || r.jadwal_ampuan[0]);
        }
      })
      .catch((e) => setInfo(e.message));
  }, [token]);

  useEffect(() => { loadDash(); }, [loadDash]);

  useEffect(() => {
    if (!selectedJadwal) return;
    apiFetch(`/api/dosen/kelas-peserta?kelas=${encodeURIComponent(selectedJadwal.kelas)}&kode_mk=${encodeURIComponent(selectedJadwal.kode_mk)}&periode=${encodeURIComponent(dash.periode)}`, { token })
      .then((r) => {
        setPeserta(r.peserta || []);
        const pInit = {};
        const nInit = {};
        (r.peserta || []).forEach((m) => {
          pInit[m.nim] = 'H';
          nInit[m.nim] = m.nilai?.nilai_angka ?? '';
        });
        setPresensiMap(pInit);
        setNilaiMap(nInit);
      })
      .catch((e) => setInfo(e.message));
  }, [selectedJadwal, dash.periode, token]);

  const handleFotoDosen = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 300, 0.78);
    setProfilForm((p) => ({ ...p, foto_url: dataUrl }));
  };

  const simpanProfilDosen = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/dosen/profil', { token, method: 'PUT', body: profilForm });
      setInfo('Biodata & foto dosen berhasil diperbarui.');
    } catch (err) { setInfo(err.message); }
  };

  const terapkanCopasExcel = () => {
    const lines = pasteText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const next = { ...nilaiMap };
    let cocok = 0;
    const mapNorm = new Map(peserta.map((m) => [String(m.nim).replace(/\./g, '').toUpperCase(), m.nim]));
    lines.forEach((line) => {
      const cols = line.split(/[\t,;]+/).map((c) => c.trim());
      if (cols.length >= 2) {
        const key = cols[0].replace(/\./g, '').toUpperCase();
        const nimAsli = mapNorm.get(key);
        const angka = Number(cols[1].replace(',', '.'));
        if (nimAsli && !Number.isNaN(angka)) {
          next[nimAsli] = angka;
          cocok++;
        }
      }
    });
    setNilaiMap(next);
    setPasteText('');
    setInfo(`${cocok} nilai berhasil dipetakan dari copas Excel. Klik "Simpan Semua Nilai" untuk menyimpan.`);
  };

  const simpanBapPresensi = async (e) => {
    e.preventDefault();
    if (!selectedJadwal) return;
    try {
      await apiFetch('/api/dosen/jurnal-presensi', {
        token,
        method: 'POST',
        body: {
          kode_periode: dash.periode,
          sesi_waktu: sesiWaktu,
          kode_mk: selectedJadwal.kode_mk,
          nama_mk: selectedJadwal.nama_mk,
          kelas: selectedJadwal.kelas,
          materi_pokok: materi,
          presensi: peserta.map((m) => ({
            nim: m.nim,
            nama_mahasiswa: m.nama_lengkap,
            status_hadir: presensiMap[m.nim] || 'H'
          }))
        }
      });
      setMateri('');
      loadDash();
      setInfo(`Jurnal BAP (${sesiWaktu}) & presensi kelas berhasil disimpan.`);
    } catch (err) { setInfo(err.message); }
  };

  const simpanNilaiKelas = async () => {
    if (!selectedJadwal) return;
    try {
      const res = await apiFetch('/api/dosen/nilai', {
        token,
        method: 'POST',
        body: {
          kode_periode: dash.periode,
          semester: peserta[0]?.semester || 1,
          kode_mk: selectedJadwal.kode_mk,
          nama_mk: selectedJadwal.nama_mk,
          sks: selectedJadwal.sks,
          items: peserta.map((m) => ({ nim: m.nim, nilai_angka: nilaiMap[m.nim] }))
        }
      });
      setInfo(`Berhasil menyimpan ${res.tersimpan} nilai mahasiswa (Skala Resmi IAINI).`);
    } catch (err) { setInfo(err.message); }
  };

  const uploadArsip = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/dosen/arsip', { token, method: 'POST', body: arsipForm });
      setArsipForm({ ...arsipForm, judul_dokumen: '', file_url: '' });
      loadDash();
      setInfo('Arsip perangkat perkuliahan berhasil disimpan.');
    } catch (err) { setInfo(err.message); }
  };

  const setujuiKrsPa = async (nim, status_krs) => {
    try {
      await apiFetch('/api/dosen/krs-validasi', { token, method: 'POST', body: { nim, kode_periode: dash.periode, status_krs } });
      setInfo(`Status KRS NIM ${nim} diubah menjadi ${status_krs}.`);
    } catch (err) { setInfo(err.message); }
  };

  return (
    <div className="space-y-5">
      {info && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">{info}</div>}

      {/* BIODATA & FOTO DOSEN */}
      {subTab === 'profil_dosen' && (
        <form onSubmit={simpanProfilDosen} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 text-xs">
          <div className="flex justify-between items-center border-b pb-3">
            <div>
              <h2 className="text-lg font-bold">Biodata & Foto Dosen ({user.username})</h2>
              <p className="text-slate-500">Perbarui gelar, bidang keahlian, kontak, dan foto profil dosen</p>
            </div>
            <button type="submit" className="flex items-center gap-1.5 bg-emerald-700 text-white px-4 py-2 rounded-lg font-bold cursor-pointer">
              <Save className="w-4 h-4" /> Simpan Profil
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="flex flex-col items-center gap-2">
              <div className="w-28 h-36 rounded-xl border-2 border-dashed border-emerald-400 bg-slate-50 overflow-hidden flex items-center justify-center">
                {profilForm.foto_url ? <img src={profilForm.foto_url} alt="Dosen" className="w-full h-full object-cover" /> : 'Foto Dosen'}
              </div>
              <label className="flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold px-3 py-1.5 rounded-lg cursor-pointer">
                <Camera className="w-3.5 h-3.5" /> Ganti Foto
                <input type="file" accept="image/*" onChange={handleFotoDosen} className="hidden" />
              </label>
            </div>
            <div className="flex-1 grid sm:grid-cols-2 gap-3">
              <input placeholder="Nama & Gelar Lengkap" value={profilForm.nama_gelar || ''} onChange={(e) => setProfilForm({ ...profilForm, nama_gelar: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Jabatan Fungsional" value={profilForm.jabatan_fungsional || ''} onChange={(e) => setProfilForm({ ...profilForm, jabatan_fungsional: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Pendidikan Terakhir (S2/S3)" value={profilForm.pendidikan_terakhir || ''} onChange={(e) => setProfilForm({ ...profilForm, pendidikan_terakhir: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Bidang Keahlian" value={profilForm.bidang_keahlian || ''} onChange={(e) => setProfilForm({ ...profilForm, bidang_keahlian: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="No. HP / WA" value={profilForm.no_hp || ''} onChange={(e) => setProfilForm({ ...profilForm, no_hp: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Email" value={profilForm.email || ''} onChange={(e) => setProfilForm({ ...profilForm, email: e.target.value })} className="border rounded-lg p-2" />
              <input placeholder="Alamat" value={profilForm.alamat || ''} onChange={(e) => setProfilForm({ ...profilForm, alamat: e.target.value })} className="sm:col-span-2 border rounded-lg p-2" />
            </div>
          </div>
        </form>
      )}

      {(subTab === 'bap' || subTab === 'nilai') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-bold text-slate-600 uppercase">Pilih Kelas Ampuan ({dash.periode}):</div>
          <div className="flex flex-wrap gap-2">
            {dash.jadwal_ampuan.length === 0 ? (
              <span className="text-xs text-slate-400">Belum ada kelas terdaftar untuk kode dosen {user.username}.</span>
            ) : dash.jadwal_ampuan.map((j) => (
              <button
                key={j.id_jadwal || `${j.kode_mk}-${j.kelas}`}
                onClick={() => setSelectedJadwal(j)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  selectedJadwal?.kelas === j.kelas && selectedJadwal?.kode_mk === j.kode_mk
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {j.kelas} • {j.nama_mk}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* BAP & PRESENSI PAGI/SIANG */}
      {subTab === 'bap' && (
        <div className="grid lg:grid-cols-3 gap-5">
          <form onSubmit={simpanBapPresensi} className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-lg">Input BAP & Presensi (Pagi / Siang)</h2>
              <div className="flex gap-1.5 text-xs">
                {['PAGI', 'SIANG'].map((s) => (
                  <button type="button" key={s} onClick={() => setSesiWaktu(s)} className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${sesiWaktu === s ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    Sesi {s}
                  </button>
                ))}
              </div>
            </div>
            <input required placeholder="Materi pokok perkuliahan hari ini..." value={materi} onChange={(e) => setMateri(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm" />
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 text-xs">
              {peserta.map((m) => (
                <div key={m.nim} className="py-2 flex items-center justify-between">
                  <div>
                    <span className="font-bold">{m.nama_lengkap}</span>
                    <span className="text-slate-400 ml-2 font-mono">{m.nim}</span>
                  </div>
                  <div className="flex gap-1">
                    {['H', 'A', 'I', 'S'].map((st) => (
                      <button
                        type="button"
                        key={st}
                        onClick={() => setPresensiMap({ ...presensiMap, [m.nim]: st })}
                        className={`w-7 h-7 rounded font-bold cursor-pointer ${
                          presensiMap[m.nim] === st ? `abs-${st} ring-2 ring-slate-700` : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <button type="submit" className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 rounded-lg text-xs cursor-pointer">
              Simpan Jurnal & Presensi ({sesiWaktu})
            </button>
          </form>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h3 className="font-bold">Riwayat Kehadiran Mengajar</h3>
            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 text-xs">
              {dash.jurnal.map((j) => (
                <div key={j.id_jurnal} className="py-2.5">
                  <div className="font-bold text-emerald-800">{j.kelas} • {j.kode_mk} <span className="text-[10px] bg-emerald-100 px-1.5 py-0.5 rounded">{j.sesi_waktu || 'PAGI'}</span></div>
                  <div className="text-slate-700">{j.materi_pokok}</div>
                  <div className="text-slate-400">{j.tanggal}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* INPUT NILAI EDITABLE + COPAS EXCEL + KELAYAKAN UAS 75% */}
      {subTab === 'nilai' && (
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-lg">Pratinjau Nilai Editable (Skala Resmi IAINI A+ s.d. E)</h2>
              <p className="text-xs text-slate-500">Dukung copas langsung dari Excel + indikator kelayakan UAS ≥ 75%</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => exportCsv(`nilai-${selectedJadwal?.kelas || 'kelas'}`, peserta.map((m) => ({ nim: m.nim, nama: m.nama_lengkap, nilai_angka: nilaiMap[m.nim] ?? '', grade: previewHurufIaini(nilaiMap[m.nim]), hadir_persen: m.kehadiran_persen })))}
                className="border border-slate-300 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Export CSV
              </button>
              <button onClick={simpanNilaiKelas} className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-xs font-bold cursor-pointer">
                <Save className="w-4 h-4" /> Simpan Semua Nilai
              </button>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
            <div className="font-bold text-slate-700 flex items-center gap-1.5"><ClipboardPaste className="w-3.5 h-3.5 text-emerald-700" /> Copas Massal dari Excel (Format: NIM [Tab] Nilai)</div>
            <div className="flex gap-2">
              <textarea rows={2} value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder={'2404010007\t88\n2404010008\t92'} className="flex-1 border border-slate-300 rounded-lg p-2 bg-white font-mono" />
              <button type="button" onClick={terapkanCopasExcel} className="bg-slate-800 text-white font-bold px-3 rounded-lg cursor-pointer">Terapkan</button>
            </div>
          </div>

          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-100 border-y border-slate-200">
                <th className="p-2.5">NIM</th>
                <th className="p-2.5">Nama Mahasiswa</th>
                <th className="p-2.5 text-center">Kehadiran / UAS</th>
                <th className="p-2.5 w-32">Nilai (0-100)</th>
                <th className="p-2.5 text-center">Pratinjau Grade</th>
                <th className="p-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {peserta.map((m) => (
                <tr key={m.nim}>
                  <td className="p-2.5 font-mono">{m.nim}</td>
                  <td className="p-2.5 font-semibold">{m.nama_lengkap}</td>
                  <td className="p-2.5 text-center">
                    <span className={`px-2 py-0.5 rounded-full font-bold ${m.layak_uas ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                      {m.kehadiran_persen}% {m.layak_uas ? 'Layak' : '<75%'}
                    </span>
                  </td>
                  <td className="p-2.5">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      disabled={Boolean(m.nilai?.terkunci)}
                      value={nilaiMap[m.nim] ?? ''}
                      onChange={(e) => setNilaiMap({ ...nilaiMap, [m.nim]: e.target.value })}
                      className="w-24 border border-slate-300 rounded px-2 py-1 disabled:bg-slate-100"
                    />
                  </td>
                  <td className="p-2.5 text-center font-extrabold text-emerald-800">{previewHurufIaini(nilaiMap[m.nim])}</td>
                  <td className="p-2.5 text-[11px]">{m.nilai?.terkunci ? '🔒 Terkunci TU' : 'Editable'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* BIMBINGAN PA & ARSIP RPS */}
      {subTab === 'pa_arsip' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h2 className="font-bold text-lg">Mahasiswa Bimbingan Akademik (PA)</h2>
            <div className="divide-y divide-slate-100 text-xs">
              {dash.mahasiswa_pa.length === 0 ? (
                <div className="py-6 text-slate-400 text-center">Tidak ada mahasiswa bimbingan PA terdaftar pada kode dosen ini.</div>
              ) : dash.mahasiswa_pa.map((m) => (
                <div key={m.nim} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-bold">{m.nama_lengkap}</div>
                    <div className="text-slate-500">{m.nim} • {m.kode_prodi} ({m.kelas})</div>
                  </div>
                  <button onClick={() => setujuiKrsPa(m.nim, 'DISETUJUI')} className="flex items-center gap-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold px-3 py-1.5 rounded-lg cursor-pointer">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Setujui KRS
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="font-bold text-lg">Arsip Perangkat Kuliah (Silabus / RPS / Modul / Soal)</h2>
            <form onSubmit={uploadArsip} className="space-y-2.5 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="grid grid-cols-3 gap-2">
                <select value={arsipForm.jenis_dokumen} onChange={(e) => setArsipForm({ ...arsipForm, jenis_dokumen: e.target.value })} className="border border-slate-300 rounded p-2 bg-white">
                  <option>RPS</option><option>SILABUS</option><option>MODUL</option><option>SOAL_UTS</option><option>SOAL_UAS</option>
                </select>
                <input required placeholder="Kode MK" value={arsipForm.kode_mk} onChange={(e) => setArsipForm({ ...arsipForm, kode_mk: e.target.value })} className="border border-slate-300 rounded p-2 bg-white" />
                <input placeholder="Kelas" value={arsipForm.kelas} onChange={(e) => setArsipForm({ ...arsipForm, kelas: e.target.value })} className="border border-slate-300 rounded p-2 bg-white" />
              </div>
              <input required placeholder="Judul Dokumen" value={arsipForm.judul_dokumen} onChange={(e) => setArsipForm({ ...arsipForm, judul_dokumen: e.target.value })} className="w-full border border-slate-300 rounded p-2 bg-white" />
              <input placeholder="URL File (Google Drive / Cloud)" value={arsipForm.file_url} onChange={(e) => setArsipForm({ ...arsipForm, file_url: e.target.value })} className="w-full border border-slate-300 rounded p-2 bg-white" />
              <button type="submit" className="flex items-center gap-1.5 bg-emerald-700 text-white font-bold px-4 py-2 rounded-lg cursor-pointer">
                <FileUp className="w-3.5 h-3.5" /> Simpan Arsip
              </button>
            </form>
            <div className="divide-y divide-slate-100 text-xs">
              {dash.arsip.map((a) => (
                <div key={a.id_arsip} className="py-2 flex justify-between">
                  <span><b>[{a.jenis_dokumen}]</b> {a.judul_dokumen} ({a.kode_mk})</span>
                  {a.file_url && <a href={a.file_url} target="_blank" rel="noreferrer" className="text-emerald-700 font-bold underline">Buka</a>}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
