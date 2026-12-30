import { useEffect, useState } from 'react';
import LogoIaini from './LogoIaini';

const PRODI_META = {
  HKI: {
    fakultas: 'FAKULTAS SYARIAH',
    prodi: 'PROGRAM STUDI HUKUM KELUARGA ISLAM (HKI)',
    file: '/assets/kop-hki.png'
  },
  MPI: {
    fakultas: 'FAKULTAS TARBIYAH',
    prodi: 'PROGRAM STUDI MANAJEMEN PENDIDIKAN ISLAM (MPI)',
    file: '/assets/kop-mpi.png'
  },
  PBA: {
    fakultas: 'FAKULTAS TARBIYAH',
    prodi: 'PROGRAM STUDI PENDIDIKAN BAHASA ARAB (PBA)',
    file: '/assets/kop-pba.png'
  },
  IHA: {
    fakultas: 'FAKULTAS USHULUDDIN',
    prodi: 'PROGRAM STUDI ILMU HADIS (IHA)',
    file: '/assets/kop-iha.png'
  },
  ILHA: {
    fakultas: 'FAKULTAS USHULUDDIN',
    prodi: 'PROGRAM STUDI ILMU HADIS (IHA)',
    file: '/assets/kop-iha.png'
  },
  IAT: {
    fakultas: 'FAKULTAS USHULUDDIN',
    prodi: "PROGRAM STUDI ILMU AL-QUR'AN DAN TAFSIR (IAT)",
    file: '/assets/kop-iat.png'
  }
};

function detectProdiCode(kodeProdi, subKop) {
  const direct = String(kodeProdi || '').trim().toUpperCase();
  if (PRODI_META[direct]) return direct;
  const match = String(subKop || '').toUpperCase().match(/\b(HKI|MPI|PBA|ILHA|IHA|IAT)\b/);
  return match ? match[1] : '';
}

export default function KopResmi({
  judul,
  subjudul,
  subKop,
  kodeProdi,
  nomorDokumen,
  tipeKop = 'PRODI'
}) {
  const isLembaga = String(tipeKop || '').toUpperCase() === 'LEMBAGA';
  const code = isLembaga ? '' : detectProdiCode(kodeProdi, subKop);
  const meta = code ? PRODI_META[code] : null;

  const kopImageSrc = isLembaga
    ? '/assets/kop-lembaga.png'
    : (meta?.file || '/assets/kop-lembaga.png');

  const [useImageKop, setUseImageKop] = useState(true);

  useEffect(() => {
    setUseImageKop(true);
  }, [kopImageSrc]);

  return (
    <div className="mb-4">
      {/* MODE 1: File Kop PNG Asli IAINI (jika tersedia di public/assets/) */}
      {useImageKop ? (
        <div className="pb-1">
          <img
            src={kopImageSrc}
            alt="Kop Resmi Institut Agama Islam Nurul Iman"
            onError={() => setUseImageKop(false)}
            className="w-full h-auto max-h-44 object-contain mx-auto"
          />
        </div>
      ) : (
        /* MODE 2: Fallback Kop Resmi Standar IAINI (Pita 5 Warna + Logo + Blok OFFICE) */
        <div className="relative pl-4 border-b-[3px] border-double border-[#00554E] pb-3">
          <div className="absolute left-0 top-0 bottom-0 w-1.5 flex flex-col overflow-hidden rounded-xs">
            <span className="flex-1 bg-[#00554E]" />
            <span className="flex-1 bg-[#CC8100]" />
            <span className="flex-1 bg-[#1D4ED8]" />
            <span className="flex-1 bg-[#B91C1C]" />
            <span className="flex-1 bg-[#1E293B]" />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-15 h-15 flex items-center justify-center shrink-0">
                <LogoIaini className="w-15 h-15" fallbackClassName="w-10 h-10 text-[#00554E]" />
              </div>

              <div className="leading-[1.18]">
                <div className="text-[10.5px] font-bold tracking-[0.08em] uppercase text-slate-800">
                  KEMENTERIAN AGAMA REPUBLIK INDONESIA
                </div>
                <div className="text-[14px] sm:text-[16px] font-black tracking-tight text-[#00423B] whitespace-nowrap">
                  INSTITUT AGAMA ISLAM NURUL IMAN
                </div>
                {meta ? (
                  <>
                    <div className="text-[10.5px] font-extrabold text-[#CC8100] tracking-wide">
                      {meta.fakultas}
                    </div>
                    <div className="text-[10.5px] font-bold text-slate-800">
                      {meta.prodi}
                    </div>
                  </>
                ) : (
                  <div className="text-[11px] font-bold text-[#00554E] uppercase">
                    {subKop || 'PARUNG - BOGOR • JAWA BARAT'}
                  </div>
                )}
              </div>
            </div>

            <div className="text-right text-[10px] leading-[1.35] text-slate-700 shrink-0 border-l border-slate-300 pl-3 hidden sm:block">
              <div className="font-extrabold text-[#CC8100] tracking-wider">OFFICE:</div>
              <div>Jl. Nurul Iman No. 1, Parung, Bogor</div>
              <div>Website: www.iaini.ac.id</div>
              <div>Telepon: 0822 1037 2525</div>
            </div>
          </div>
        </div>
      )}

      {/* Sub-label dokumen opsional hanya untuk KHS / KRS / Jadwal (bukan SKMA yang sudah punya judul sendiri) */}
      {(judul || subjudul || nomorDokumen) && !String(judul || '').toUpperCase().includes('SURAT KETERANGAN') && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-slate-600">
          <div className="font-extrabold uppercase text-[#00554E]">{judul}</div>
          <div className="flex items-center gap-3">
            {subjudul && <span className="font-semibold">{subjudul}</span>}
            {nomorDokumen && <span className="font-mono text-[10px]">No: {nomorDokumen}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
