import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { apiFetch } from '../api';
import LembarSuratResmi from './LembarSuratResmi';

export default function TuGeneratorDokumen({ token }) {
  const [jenis, setJenis] = useState('SKMA'); // SKMA | SIDANG | JADWAL
  const [mhsList, setMhsList] = useState([]);
  const [qrList, setQrList] = useState([]);
  const [jadwalList, setJadwalList] = useState([]);
  const [tanggalCetak] = useState(() => new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }));

  // SKMA State
  const [skma, setSkma] = useState({
    tipeKop: 'LEMBAGA', nomorSurat: '0001/INT.A1.01.AKD/B/BAAK-IAINI/XII/2026',
    nim: '', nama: '', kodeProdi: 'HKI', semester: '2', tempatTglLahir: '', asrama: '',
    keperluan: 'Pengajuan Tunjangan / Beasiswa / Administrasi Instansi'
  });

  // BAP Sidang Munaqosyah / Proposal State
  const [sidang, setSidang] = useState(() => ({
    kategori: 'MUNAQOSYAH', tipeKop: 'PRODI', kodeProdi: 'HKI',
    tanggal: new Date().toISOString().slice(0, 10), nim: '', nama: '',
    judulSkripsi: '', ketuaSidang: '', penguji1: '', penguji2: '',
    nilaiKetua: 88, nilaiP1: 86, nilaiP2: 87
  }));

  // Filter Cetak Jadwal
  const [filterJadwal, setFilterJadwal] = useState({ mode: 'KELAS', kataKunci: '' });

  useEffect(() => {
    apiFetch('/api/tu/mahasiswa', { token }).then((r) => setMhsList(r.items || [])).catch(() => {});
    apiFetch('/api/tu/qr-ttd', { token }).then((r) => setQrList(r.items || [])).catch(() => {});
    apiFetch('/api/jadwal', { token }).then((r) => setJadwalList(r.items || [])).catch(() => {});
  }, [token]);

  const pilihMhsSkma = (nim) => {
    const m = mhsList.find((x) => x.nim === nim);
    if (!m) return;
    setSkma((prev) => ({
      ...prev,
      nim: m.nim,
      nama: m.nama_lengkap,
      kodeProdi: m.kode_prodi,
      semester: String(m.semester || 1),
      tempatTglLahir: `${m.tempat_lahir || '-'}, ${m.tgl_lahir || '-'}`,
      asrama: `${m.pondok_asrama || '-'} ${m.kamar ? `(${m.kamar})` : ''}`
    }));
  };

  const pilihMhsSidang = (nim) => {
    const m = mhsList.find((x) => x.nim === nim);
    if (!m) return;
    setSidang((prev) => ({ ...prev, nim: m.nim, nama: m.nama_lengkap, kodeProdi: m.kode_prodi }));
  };

  const rataSidang = ((Number(sidang.nilaiKetua || 0) + Number(sidang.nilaiP1 || 0) + Number(sidang.nilaiP2 || 0)) / 3).toFixed(2);
  const statusSidang = Number(rataSidang) >= 70 ? 'LULUS' : 'PERBAIKAN / MENGULANG';

  const pejabatAktif = (kodeProdi, tipeKop) => {
    const key = tipeKop === 'LEMBAGA' ? 'LEMBAGA' : kodeProdi;
    return qrList.find((q) => String(q.kode_prodi).toUpperCase() === String(key).toUpperCase()) || qrList[0] || null;
  };

  const jadwalCetak = jadwalList.filter((j) => {
    const q = filterJadwal.kataKunci.trim().toLowerCase();
    if (!q) return true;
    return filterJadwal.mode === 'KELAS'
      ? String(j.kelas || '').toLowerCase().includes(q)
      : `${j.nama_dosen || ''} ${j.kode_dosen || ''}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5 text-xs">
      {/* Selector Jenis Generator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'SKMA', label: 'Generator SKMA (Aktif Kuliah)' },
            { id: 'SIDANG', label: 'Generator BAP Munaqosyah & Proposal' },
            { id: 'JADWAL', label: 'Cetak Jadwal Berkop (Kelas / Dosen)' }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setJenis(t.id)}
              className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${jenis === t.id ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button onClick={() => window.print()} className="flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-bold px-4 py-2 rounded-xl cursor-pointer">
          <Printer className="w-4 h-4" /> Cetak PDF 1 Lembar
        </button>
      </div>

      {/* 1. GENERATOR SKMA */}
      {jenis === 'SKMA' && (
        <div className="grid lg:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5 print:hidden">
            <h3 className="font-bold text-sm">Parameter SKMA</h3>
            <select onChange={(e) => pilihMhsSkma(e.target.value)} className="w-full border rounded-lg p-2 bg-white">
              <option value="">-- Pilih Mahasiswa S1 --</option>
              {mhsList.map((m) => <option key={m.nim} value={m.nim}>{m.nim} - {m.nama_lengkap} ({m.kode_prodi})</option>)}
            </select>
            <select value={skma.tipeKop} onChange={(e) => setSkma({ ...skma, tipeKop: e.target.value })} className="w-full border rounded-lg p-2 bg-white">
              <option value="LEMBAGA">Kop Resmi Lembaga (IAINI)</option>
              <option value="PRODI">Kop Program Studi</option>
            </select>
            <input placeholder="Nomor Surat" value={skma.nomorSurat} onChange={(e) => setSkma({ ...skma, nomorSurat: e.target.value })} className="w-full border rounded-lg p-2" />
            <input placeholder="Nama Mahasiswa" value={skma.nama} onChange={(e) => setSkma({ ...skma, nama: e.target.value })} className="w-full border rounded-lg p-2" />
            <input placeholder="NIM" value={skma.nim} onChange={(e) => setSkma({ ...skma, nim: e.target.value })} className="w-full border rounded-lg p-2" />
            <textarea rows={2} placeholder="Keperluan SKMA" value={skma.keperluan} onChange={(e) => setSkma({ ...skma, keperluan: e.target.value })} className="w-full border rounded-lg p-2" />
          </div>

          <div className="lg:col-span-2">
            <LembarSuratResmi tipeKop={skma.tipeKop} kodeProdi={skma.kodeProdi} hideDocHeader>
            <div className="text-center space-y-0.5 py-2">
              <div className="text-base font-extrabold underline uppercase">SURAT KETERANGAN MAHASISWA AKTIF</div>
              <div className="font-mono text-xs">Nomor: {skma.nomorSurat}</div>
            </div>
            <p className="leading-relaxed text-sm">
              Yang bertanda tangan di bawah ini menerangkan dengan sesungguhnya bahwa mahasiswa berikut:
            </p>
            <table className="w-full text-sm">
              <tbody>
                <tr><td className="py-1 w-44">Nama Lengkap</td><td className="py-1 font-bold">: {skma.nama || '................................'}</td></tr>
                <tr><td className="py-1">Nomor Induk Mahasiswa</td><td className="py-1 font-mono">: {skma.nim || '................................'}</td></tr>
                <tr><td className="py-1">Program Studi / Jenjang</td><td className="py-1">: {skma.kodeProdi} / Sarjana (S1)</td></tr>
                <tr><td className="py-1">Semester Berjalan</td><td className="py-1">: Semester {skma.semester}</td></tr>
                <tr><td className="py-1">Tempat, Tanggal Lahir</td><td className="py-1">: {skma.tempatTglLahir || '-'}</td></tr>
                <tr><td className="py-1">Domisili Ma'had / Asrama</td><td className="py-1">: {skma.asrama || '-'}</td></tr>
              </tbody>
            </table>
            <p className="leading-relaxed text-sm">
              adalah benar-benar tercatat sebagai <b>Mahasiswa Aktif</b> pada Institut Agama Islam Nurul Iman (IAINI) Parung - Bogor. Surat keterangan ini dibuat untuk keperluan: <b>{skma.keperluan}</b>.
            </p>
            {(() => {
              const p = pejabatAktif(skma.kodeProdi, skma.tipeKop);
              return (
                <div className="pt-6 flex justify-end text-xs">
                  <div className="text-center space-y-1">
                    <div>Parung - Bogor, {tanggalCetak}</div>
                    <div className="font-semibold">{p?.jabatan_ttd || 'Kepala Bagian Tata Usaha / Akademik'}</div>
                    {p?.qr_url ? <img src={p.qr_url} alt="QR" className="w-16 h-16 mx-auto object-contain" /> : <div className="h-14" />}
                    <div className="font-bold underline">{p?.nama_pejabat || 'Pejabat Penandatangan'}</div>
                    <div>NIDN/NIP: {p?.nidn_nip || '-'}</div>
                  </div>
                </div>
              );
            })()}
            </LembarSuratResmi>
          </div>
        </div>
      )}

      {/* 2. GENERATOR BAP SIDANG MUNAQOSYAH & PROPOSAL */}
      {jenis === 'SIDANG' && (
        <div className="grid lg:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5 print:hidden">
            <h3 className="font-bold text-sm">Data Sidang & Penilaian</h3>
            <div className="grid grid-cols-2 gap-2">
              <select value={sidang.kategori} onChange={(e) => setSidang({ ...sidang, kategori: e.target.value })} className="border rounded-lg p-2 bg-white">
                <option value="MUNAQOSYAH">Sidang Munaqosyah</option>
                <option value="PROPOSAL">Seminar Proposal</option>
              </select>
              <select value={sidang.tipeKop} onChange={(e) => setSidang({ ...sidang, tipeKop: e.target.value })} className="border rounded-lg p-2 bg-white">
                <option value="PRODI">Kop Prodi</option>
                <option value="LEMBAGA">Kop Lembaga</option>
              </select>
            </div>
            <select onChange={(e) => pilihMhsSidang(e.target.value)} className="w-full border rounded-lg p-2 bg-white">
              <option value="">-- Pilih Mahasiswa --</option>
              {mhsList.map((m) => <option key={m.nim} value={m.nim}>{m.nim} - {m.nama_lengkap}</option>)}
            </select>
            <textarea rows={2} placeholder="Judul Skripsi / Proposal" value={sidang.judulSkripsi} onChange={(e) => setSidang({ ...sidang, judulSkripsi: e.target.value })} className="w-full border rounded-lg p-2" />
            <input placeholder="Ketua Sidang" value={sidang.ketuaSidang} onChange={(e) => setSidang({ ...sidang, ketuaSidang: e.target.value })} className="w-full border rounded-lg p-2" />
            <input placeholder="Penguji I" value={sidang.penguji1} onChange={(e) => setSidang({ ...sidang, penguji1: e.target.value })} className="w-full border rounded-lg p-2" />
            <input placeholder="Penguji II" value={sidang.penguji2} onChange={(e) => setSidang({ ...sidang, penguji2: e.target.value })} className="w-full border rounded-lg p-2" />
            <div className="grid grid-cols-3 gap-2">
              <input type="number" placeholder="N. Ketua" value={sidang.nilaiKetua} onChange={(e) => setSidang({ ...sidang, nilaiKetua: e.target.value })} className="border rounded-lg p-2" />
              <input type="number" placeholder="N. P1" value={sidang.nilaiP1} onChange={(e) => setSidang({ ...sidang, nilaiP1: e.target.value })} className="border rounded-lg p-2" />
              <input type="number" placeholder="N. P2" value={sidang.nilaiP2} onChange={(e) => setSidang({ ...sidang, nilaiP2: e.target.value })} className="border rounded-lg p-2" />
            </div>
          </div>

          <div className="lg:col-span-2">
            <LembarSuratResmi tipeKop={sidang.tipeKop} kodeProdi={sidang.kodeProdi} hideDocHeader>
            <div className="text-center font-extrabold text-sm uppercase underline">
              BERITA ACARA & LEMBAR PENILAIAN {sidang.kategori === 'PROPOSAL' ? 'SEMINAR PROPOSAL SKRIPSI' : 'SIDANG MUNAQOSYAH SKRIPSI'}
            </div>
            <div className="grid grid-cols-2 gap-2 bg-slate-50 border rounded-xl p-3">
              <div><b>Nama:</b> {sidang.nama || '-'}</div>
              <div><b>NIM / Prodi:</b> {sidang.nim || '-'} / {sidang.kodeProdi}</div>
              <div className="col-span-2"><b>Judul:</b> {sidang.judulSkripsi || '-'}</div>
            </div>
            <table className="tbl-booktabs text-xs">
              <thead>
                <tr><th>Unsur Penguji</th><th>Nama Penguji</th><th className="text-center">Nilai Angka</th><th className="text-center">Paraf</th></tr>
              </thead>
              <tbody>
                <tr><td className="font-bold">Ketua Sidang</td><td>{sidang.ketuaSidang || '-'}</td><td className="text-center font-bold">{sidang.nilaiKetua}</td><td className="h-10"></td></tr>
                <tr><td className="font-bold">Penguji I</td><td>{sidang.penguji1 || '-'}</td><td className="text-center font-bold">{sidang.nilaiP1}</td><td className="h-10"></td></tr>
                <tr><td className="font-bold">Penguji II</td><td>{sidang.penguji2 || '-'}</td><td className="text-center font-bold">{sidang.nilaiP2}</td><td className="h-10"></td></tr>
              </tbody>
            </table>
            <div className="flex justify-between border-y-2 border-slate-800 bg-emerald-50 px-4 py-2.5 font-bold">
              <span>Nilai Rata-Rata: {rataSidang}</span>
              <span>Keputusan Majelis Sidang: {statusSidang}</span>
            </div>
            </LembarSuratResmi>
          </div>
        </div>
      )}

      {/* 3. CETAK JADWAL BERKOP */}
      {jenis === 'JADWAL' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-2 print:hidden">
            <select value={filterJadwal.mode} onChange={(e) => setFilterJadwal({ ...filterJadwal, mode: e.target.value })} className="border rounded-lg px-3 py-1.5 bg-white font-semibold">
              <option value="KELAS">Filter Per Kelas</option>
              <option value="DOSEN">Filter Per Dosen</option>
            </select>
            <input
              value={filterJadwal.kataKunci}
              onChange={(e) => setFilterJadwal({ ...filterJadwal, kataKunci: e.target.value })}
              placeholder={filterJadwal.mode === 'KELAS' ? 'Ketik kelas (mis. HKI 2A)...' : 'Ketik nama / kode dosen...'}
              className="border rounded-lg px-3 py-1.5 w-64"
            />
          </div>

          <section>
            <LembarSuratResmi tipeKop="LEMBAGA" judul="Jadwal Perkuliahan Resmi S1" subjudul={filterJadwal.kataKunci ? `${filterJadwal.mode}: ${filterJadwal.kataKunci}` : 'Seluruh Kelas S1'}>
            <table className="tbl-booktabs text-xs">
              <thead>
                <tr><th>Kelas</th><th>Hari & Jam</th><th>Kode MK</th><th>Mata Kuliah</th><th className="text-center">SKS</th><th>Dosen Pengampu</th><th>Ruang</th></tr>
              </thead>
              <tbody>
                {jadwalCetak.map((j, idx) => (
                  <tr key={j.id_jadwal || idx}>
                    <td className="font-bold">{j.kelas}</td>
                    <td>{j.hari} {j.jam_mulai ? `(${j.jam_mulai}-${j.jam_selesai || ''})` : ''}</td>
                    <td className="font-mono">{j.kode_mk}</td>
                    <td className="font-semibold">{j.nama_mk}</td>
                    <td className="text-center">{j.sks}</td>
                    <td>{j.nama_dosen || j.kode_dosen || '-'}</td>
                    <td>{j.ruang || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </LembarSuratResmi>
          </section>
        </div>
      )}
    </div>
  );
}
