import { useMemo, useState } from 'react';
import { ClipboardPaste, Save } from 'lucide-react';
import { apiFetch } from '../api';

export default function TuAbsensiCopas({ token }) {
  const [form, setForm] = useState(() => ({
    kode_periode: '2026/2027',
    tanggal: new Date().toISOString().slice(0, 10),
    sesi_waktu: 'PAGI',
    kelas: '',
    kode_mk: 'UMUM',
    nama_mk: 'Perkuliahan Harian Ma\'had',
    kode_dosen: ''
  }));
  const [rawText, setRawText] = useState('');
  const [msg, setMsg] = useState('');

  // Parser TSV/CSV dari Excel: mendukung "NIM [Tab] Nama [Tab] H [Tab] Catatan" atau "NIM [Tab] H"
  const parsedRows = useMemo(() => {
    return rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const cols = line.split(/[\t,;]+/).map((c) => c.trim());
        const nim = cols[0] || '';
        let nama = '';
        let status = 'H';
        let catatan = '';
        if (cols.length === 2) {
          status = (cols[1] || 'H').toUpperCase()[0];
        } else if (cols.length >= 3) {
          nama = cols[1] || '';
          status = (cols[2] || 'H').toUpperCase()[0];
          catatan = cols[3] || '';
        }
        if (!['H', 'A', 'I', 'S'].includes(status)) status = 'H';
        return { nim, nama_mahasiswa: nama, status_hadir: status, catatan };
      })
      .filter((r) => r.nim && !/^nim$/i.test(r.nim));
  }, [rawText]);

  const simpanCopas = async (e) => {
    e.preventDefault();
    setMsg('');
    if (!form.kelas || parsedRows.length === 0) {
      return setMsg('Isi nama kelas dan tempel minimal 1 baris data NIM & status (H/A/I/S).');
    }
    try {
      const r = await apiFetch('/api/tu/absensi-copas', {
        token,
        method: 'POST',
        body: { ...form, rows: parsedRows }
      });
      setMsg(r.message);
      setRawText('');
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800">{msg}</div>}

      <form onSubmit={simpanCopas} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2"><ClipboardPaste className="w-4 h-4 text-emerald-700" /> Impor Copas Kehadiran Kuliah Pagi & Siang</h2>
            <p className="text-slate-500">Tempel langsung dari Spreadsheet/Excel (Format: <b>NIM [Tab] Nama [Tab] H/A/I/S [Tab] Catatan</b> atau <b>NIM [Tab] H</b>)</p>
          </div>
          <button type="submit" className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 rounded-xl cursor-pointer">
            <Save className="w-4 h-4" /> Simpan {parsedRows.length} Baris
          </button>
        </div>

        <div className="grid sm:grid-cols-6 gap-2.5">
          <input type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} className="border rounded-lg p-2" />
          <select value={form.sesi_waktu} onChange={(e) => setForm({ ...form, sesi_waktu: e.target.value })} className="border rounded-lg p-2 bg-white font-bold">
            <option value="PAGI">KULIAH PAGI</option>
            <option value="SIANG">KULIAH SIANG</option>
          </select>
          <input required placeholder="Kelas (mis. MPI 2A)" value={form.kelas} onChange={(e) => setForm({ ...form, kelas: e.target.value })} className="border rounded-lg p-2" />
          <input placeholder="Kode MK" value={form.kode_mk} onChange={(e) => setForm({ ...form, kode_mk: e.target.value })} className="border rounded-lg p-2" />
          <input placeholder="Nama MK" value={form.nama_mk} onChange={(e) => setForm({ ...form, nama_mk: e.target.value })} className="sm:col-span-2 border rounded-lg p-2" />
        </div>

        <textarea
          rows={6}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={'Contoh copas dari Excel:\n2404010007\tAnanda Rizqi Ichwana\tH\tTepat waktu\n2404010008\tBudi Santoso\tI\tIzin pondok\n2404010009\tAhmad\tA'}
          className="w-full border border-slate-300 rounded-xl p-3 font-mono"
        />

        {parsedRows.length > 0 && (
          <div className="max-h-56 overflow-y-auto border rounded-xl">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-100 border-b">
                  <th className="p-2">NIM</th>
                  <th className="p-2">Nama</th>
                  <th className="p-2 text-center">Status</th>
                  <th className="p-2">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parsedRows.map((r, i) => (
                  <tr key={i}>
                    <td className="p-2 font-mono">{r.nim}</td>
                    <td className="p-2">{r.nama_mahasiswa || '-'}</td>
                    <td className="p-2 text-center"><span className={`px-2.5 py-0.5 rounded-full abs-${r.status_hadir}`}>{r.status_hadir}</span></td>
                    <td className="p-2 text-slate-500">{r.catatan || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </form>
    </div>
  );
}
