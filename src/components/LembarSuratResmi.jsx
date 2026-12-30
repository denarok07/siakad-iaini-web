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

export default function LembarSuratResmi({
  tipeKop = 'PRODI',
  kodeProdi,
  subKop,
  judul,
  subjudul,
  nomorDokumen,
  hideDocHeader = false,
  children
}) {
  const isLembaga = String(tipeKop || '').toUpperCase() === 'LEMBAGA';
  const code = isLembaga ? '' : detectProdiCode(kodeProdi, subKop);
  const meta = code ? PRODI_META[code] : null;

  const kopImageSrc = isLembaga
    ? '/assets/kop-lembaga.png'
    : (meta?.file || '/assets/kop-lembaga.png');

  const [imgOk, setImgOk] = useState(true);

  useEffect(() => {
    setImgOk(true);
  }, [kopImageSrc]);

  return (
    <div className="overflow-x-auto pb-2 print:overflow-visible print:pb-0">
      <div className="print-paper relative mx-auto w-[210mm] min-h-[296mm] bg-white text-slate-900 shadow-lg border border-slate-200 overflow-hidden">
        {/* LATAR KOP SEPAKET (HEADER + PITA SAMPING KIRI + FOOTER) */}
        {imgOk ? (
          <img
            src={kopImageSrc}
            alt="Kop Resmi IAINI"
            onError={() => setImgOk(false)}
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-fill z-0"
          />
        ) : (
          /* Fallback Full-Page jika file PNG belum ada */
          <div className="pointer-events-none select-none absolute inset-0 z-0 flex flex-col justify-between">
            <div className="absolute left-[7mm] top-[34mm] bottom-[22mm] w-[2.5mm] flex flex-col overflow-hidden rounded-xs">
              <span className="flex-1 bg-[#00554E]" />
              <span className="flex-1 bg-[#CC8100]" />
              <span className="flex-1 bg-[#1D4ED8]" />
              <span className="flex-1 bg-[#B91C1C]" />
              <span className="flex-1 bg-[#1E293B]" />
            </div>
            <div className="px-[16mm] pt-[10mm] pb-3 border-b-[3px] border-double border-[#00554E] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <LogoIaini className="w-14 h-14" fallbackClassName="w-10 h-10 text-[#00554E]" />
                <div className="leading-tight">
                  <div className="text-[10px] font-bold uppercase tracking-wider">KEMENTERIAN AGAMA REPUBLIK INDONESIA</div>
                  <div className="text-[16px] font-black text-[#00423B]">INSTITUT AGAMA ISLAM NURUL IMAN</div>
                  <div className="text-[10px] font-bold text-[#CC8100]">{meta ? `${meta.fakultas} •${meta.prodi}` : (subKop || 'PARUNG - BOGOR')}</div>
                </div>
              </div>
              <div className="text-right text-[9.5px] leading-snug text-slate-600 border-l pl-3">
                <div className="font-bold text-[#CC8100]">OFFICE:</div>
                <div>Jl. Nurul Iman No. 1, Parung, Bogor</div>
                <div>www.iaini.ac.id • 0822 1037 2525</div>
              </div>
            </div>
            <div className="px-[16mm] pb-[8mm] text-center text-[9.5px] italic text-[#00554E]">
              "Berilmu Amaliah, Beramal Ilmiah, Berakhlakul Karimah — Institut Agama Islam Nurul Iman"
            </div>
          </div>
        )}

        {/* ZONA AMAN KONTEN (TIDAK MENABRAK HEADER, PITA KIRI, MAUPUN FOOTER) */}
        <div className="relative z-10 pt-[40mm] pr-[14mm] pb-[24mm] pl-[22mm] space-y-3.5">
          {!hideDocHeader && (judul || subjudul || nomorDokumen) && (
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-300 pb-1.5">
              <div>
                <div className="text-[13px] font-extrabold uppercase tracking-wide text-[#00423B]">{judul}</div>
                {subjudul && <div className="text-[11px] text-slate-600 font-semibold">{subjudul}</div>}
              </div>
              {nomorDokumen && <div className="font-mono text-[10.5px] text-slate-600">No: {nomorDokumen}</div>}
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}
