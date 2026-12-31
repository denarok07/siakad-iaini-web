import { useState } from 'react';
import { GraduationCap } from 'lucide-react';

const CANDIDATES = ['/assets/logo-iaini.png', '/assets/logo-iaini.jpg', '/assets/logo-iaini.jpeg', '/assets/logo-iaini.webp'];

export default function LogoIaini({ className = 'w-10 h-10', fallbackClassName = 'w-6 h-6 text-amber-300' }) {
  const [idx, setIdx] = useState(0);

  if (idx >= CANDIDATES.length) {
    return <GraduationCap className={fallbackClassName} />;
  }

  return (
    <img
      src={CANDIDATES[idx]}
      alt="Logo IAI Nurul Iman"
      onError={() => setIdx((i) => i + 1)}
      className={`${className} object-contain`}
    />
  );
}
