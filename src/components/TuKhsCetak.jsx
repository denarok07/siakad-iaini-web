import { useEffect, useMemo, useState } from 'react';
import { Printer, Lock, Unlock, Search, AlertTriangle } from 'lucide-react';
import { apiFetch } from '../api';
import LembarSuratResmi from './LembarSuratResmi';
import { exportCsv } from '../utils/exportCsv';

export default function TuKhsCetak({ token, user }) {
  const caps = user?.caps || {};
  const canNilai = Boolean(caps.canNilai);
  const [tanggalCetak] = useState(() => new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }));
  const [mhsList, setMhsList] = useState([]);
  const [cari, setCari] = useState('');
  const [selectedNim, setSelectedNim] = useState('');
  const [modeDok, setModeDok] = useState('KHS');
  const [filterSem, setFilterSem] = useState('');
  const [khs, setKhs] = useState(null);

  const [rekapNilai, setRekapNilai] = useState([]);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiFetch('/api/tu/mahasiswa', { token }).then((r) => setMhsList(r.items || [])).catch(() => {});
    if (canNilai) {
      apiFetch('/api/tu/nilai-rekap', { token }).then((r) => setRekapNilai(r.items || [])).catch(() => {});
    }
  }, [token, canNilai]);

  const mhsChips = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const list = q
      ? mhsList.filter((m) => `${m.nim} ${m.nama_lengkap} ${m.kelas} ${m.kode_prodi}`.toLowerCase().includes(q))
      : mhsList;
    return list.slice(0, 40);
  }, [mhsList, cari]);

  const bukaKhs = async (nim, mode = modeDok, sem = filterSem) => {
    setSelectedNim(nim);
    setMsg('');
    try {
      const qs = mode === 'KHS' && sem ? `?semester=${encodeURIComponent(sem)}` : '';
      const r = await apiFetch(`/api/mahasiswa/${encodeURIComponent(nim)}/khs${qs}`, { token });
      setKhs(r);
    } catch (err) {
      setMsg(err.message);
    }
  };

  const toggleKunciNilai = async (item, terkunci) => {
    try {
      await apiFetch('/api/tu/nilai/kunci', {
        token,
        method: 'PATCH',
        body: { kode_periode: item.kode_periode, kode_mk: item.kode_mk, terkunci }
      });
      const r = await apiFetch('/api/tu/nilai-rekap', { token });
      setRekapNilai(r.items || []);
      setMsg(`Nilai ${item.kode_mk} (${item.nama_mk}) ${terkunci ? 'dikunci' : 'dibuka kuncinya'}.`);
    } catch (err) {
      setMsg(err.message);
    }
  };

  const ring = khs?.ringkasan || { total_sks: 0, total_ktn: 0, ip: 0, predikat: 'Cukup', jumlah_perbaikan: 0 };

  return (
    <div className="space-y-5 text-xs">
      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800 print:hidden">{msg}</div>}

      {/* 1. CHIP KHS & TRANSKRIP 1-KLIK */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-base">Cetak KHS & Transkrip 1-Klik (Scope: {user?.prodiScope || 'ALL'})</h2>
            <p className="text-slate-500">Ketik potongan nama/kelas (mis. HKI 2A) lalu klik 1 kali nama mahasiswa</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama / kelas / NIM..." className="border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 w-52" />
            </div>
            <select
              value={modeDok}
              onChange={(e) => { setModeDok(e.target.value); if (selectedNim) bukaKhs(selectedNim, e.target.value, filterSem); }}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold"
            >
              <option value="KHS">Mode KHS</option>
              <option value="TRANSKRIP">Mode Transkrip</option>
            </select>
            {modeDok === 'KHS' && (
              <select
                value={filterSem}
                onChange={(e) => { setFilterSem(e.target.value); if (selectedNim) bukaKhs(selectedNim, modeDok, e.target.value); }}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
              >
                <option value="">Semua Smst</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Smst {s}</option>)}
              </select>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-200">
          {mhsChips.map((m) => (
            <button
              key={m.nim}
              onClick={() => bukaKhs(m.nim)}
              className={`px-2.5 py-1 rounded-lg border cursor-pointer transition ${
                selectedNim === m.nim ? 'bg-emerald-700 text-white border-emerald-700 font-bold' : 'bg-white border-slate-300 hover:border-emerald-600'
              }`}
            >
              {m.nama_lengkap} <span className="opacity-70">({m.kelas || m.kode_prodi})</span>
            </button>
          ))}
        </div>
      </section>

      {/* PRATINJAU KHS RESMI SIAP CETAK */}
      {khs && (
        <section className="space-y-3">
          <div className="bg-white rounded-xl border border-slate-200 p-3 flex justify-end gap-2 print:hidden">
            <button onClick={() => exportCsv(`${modeDok.toLowerCase()}-${selectedNim}`, khs.items || [])} className="border border-emerald-700 text-emerald-800 px-3 py-1.5 rounded-lg font-semibold cursor-pointer">Export CSV</button>
            <button onClick={() => window.print()} className="flex items-center gap-1.5 bg-emerald-800 text-white px-3.5 py-1.5 rounded-lg font-bold cursor-pointer">
              <Printer className="w-3.5 h-3.5" /> Cetak {modeDok} Resmi
            </button>
          </div>

          <LembarSuratResmi
            tipeKop="PRODI"
            kodeProdi={khs.mahasiswa?.kode_prodi}
            judul={modeDok === 'TRANSKRIP' ? 'Transkrip Nilai Akademik' : 'Kartu Hasil Studi (KHS)'}
            subjudul={`NIM ${selectedNim}`}
            nomorDokumen={`${modeDok}-${selectedNim}`}
          >

          <div className="grid grid-cols-2 gap-x-6 gap-y-1 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
            <div><b>Nama:</b> {khs.mahasiswa?.nama_lengkap || '-'}</div>
            <div><b>Program Studi:</b> {khs.mahasiswa?.kode_prodi || '-'}</div>
            <div><b>NIM:</b> {selectedNim}</div>
            <div><b>Angkatan / Kelas:</b> {khs.mahasiswa?.angkatan || '-'} / {khs.mahasiswa?.kelas || '-'}</div>
          </div>

          <table className="tbl-booktabs text-xs">
            <thead>
              <tr>
                <th className="text-center w-8">No</th>
                <th className="text-center w-10">Smst</th>
                <th>Kode</th>
                <th>Mata Kuliah</th>
                <th className="text-center">SKS</th>
                <th className="text-center">Nilai</th>
                <th className="text-center">Huruf</th>
                <th className="text-center">KTN</th>
              </tr>
            </thead>
            <tbody>
              {(khs.items || []).length === 0 ? (
                <tr><td colSpan={8} className="p-6 text-center text-slate-400">Belum ada nilai pada semester ini.</td></tr>
              ) : khs.items.map((n, i) => (
                <tr key={n.id_nilai || `${n.kode_mk}-${i}`} className={n.wajib_perbaikan ? '!bg-red-50 text-red-900' : ''}>
                  <td className="text-center">{i + 1}</td>
                  <td className="text-center">{n.semester}</td>
                  <td className="font-mono">{n.kode_mk}</td>
                  <td className="font-semibold">{n.nama_mk} {n.wajib_perbaikan && <span className="ml-1 px-1.5 py-0.5 rounded bg-red-200 text-red-900 text-[10px]">Perbaikan</span>}</td>
                  <td className="text-center">{n.sks}</td>
                  <td className="text-center">{Number(n.nilai_angka || 0).toFixed(2)}</td>
                  <td className="text-center font-bold">{n.nilai_huruf}</td>
                  <td className="text-center">{Number(n.ktn || 0).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex flex-wrap justify-between gap-2 border-y-2 border-slate-800 bg-slate-50 px-4 py-2">
            <span><b>Total SKS:</b> {ring.total_sks}</span>
            <span><b>Total KTN:</b> {Number(ring.total_ktn || 0).toFixed(2)}</span>
            <span><b>{modeDok === 'TRANSKRIP' ? 'IPK' : 'IPS'}:</b> {Number(ring.ip || 0).toFixed(2)}</span>
            <span><b>Predikat:</b> {ring.predikat}</span>
          </div>

          {ring.jumlah_perbaikan > 0 && (
            <div className="text-[11px] text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {ring.jumlah_perbaikan} mata kuliah bernilai &lt; 70,00 wajib perbaikan (kecuali Tafsir al-Qur'an &amp; Bahasa Inggris).
            </div>
          )}

          {khs.pejabat_ttd && (
            <div className="pt-2 flex justify-end text-xs">
              <div className="text-center space-y-1">
                <div>Parung - Bogor, {tanggalCetak}</div>
                <div className="font-semibold">{khs.pejabat_ttd.jabatan_ttd}</div>
                {khs.pejabat_ttd.qr_url && <img src={khs.pejabat_ttd.qr_url} alt="QR TTD" className="w-16 h-16 mx-auto object-contain" />}
                <div className="font-bold underline">{khs.pejabat_ttd.nama_pejabat}</div>
                <div className="text-[11px]">NIDN/NIP: {khs.pejabat_ttd.nidn_nip || '-'}</div>
              </div>
            </div>
          )}
          </LembarSuratResmi>
        </section>
      )}

      {/* 2. KUNCI / BUKA KUNCI NILAI PER MATA KULIAH */}
      {caps.canKunciNilai && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 print:hidden">
          <h3 className="font-bold text-sm">Kontrol Kunci Nilai Semester Aktif</h3>
          <div className="max-h-64 overflow-y-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-100 border-y border-slate-200">
                  <th className="p-2">Kode MK</th>
                  <th className="p-2">Mata Kuliah</th>
                  <th className="p-2 text-center">Jml Nilai</th>
                  <th className="p-2 text-center">Terkunci</th>
                  <th className="p-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rekapNilai.length === 0 ? (
                  <tr><td colSpan={5} className="p-4 text-center text-slate-400">Belum ada nilai pada periode aktif.</td></tr>
                ) : rekapNilai.map((r) => {
                  const locked = r.jumlah_terkunci >= r.jumlah_nilai;
                  return (
                    <tr key={`${r.kode_periode}-${r.kode_mk}`}>
                      <td className="p-2 font-mono">{r.kode_mk}</td>
                      <td className="p-2 font-semibold">{r.nama_mk}</td>
                      <td className="p-2 text-center">{r.jumlah_nilai}</td>
                      <td className="p-2 text-center font-bold">{r.jumlah_terkunci}/{r.jumlah_nilai}</td>
                      <td className="p-2 text-right">
                        <button
                          onClick={() => toggleKunciNilai(r, !locked)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-bold cursor-pointer ${
                            locked ? 'bg-amber-100 text-amber-900' : 'bg-emerald-700 text-white'
                          }`}
                        >
                          {locked ? <><Unlock className="w-3 h-3" /> Buka Kunci</> : <><Lock className="w-3 h-3" /> Kunci Nilai</>}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
