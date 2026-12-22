import React from 'react';
import { useLanguage } from '../context/LanguageContext';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  label?: string;
}

function isFinderCell(r: number, c: number, n: number): boolean {
  const inTopLeft = r < 7 && c < 7;
  const inTopRight = r < 7 && c >= n - 7;
  const inBottomLeft = r >= n - 7 && c < 7;
  if (!inTopLeft && !inTopRight && !inBottomLeft) return false;
  const lr = r >= n - 7 ? r - (n - 7) : r;
  const lc = c >= n - 7 ? c - (n - 7) : c;
  if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
  if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
  return false;
}

function isFinderReserve(r: number, c: number, n: number): boolean {
  return (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 96, label }) => {
  const { lang } = useLanguage();
  const n = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (isFinderReserve(r, c, n)) {
        if (isFinderCell(r, c, n)) cells.push({ r, c });
        continue;
      }
      if (r === 6 || c === 6) {
        if ((r + c) % 2 === 0) cells.push({ r, c });
        continue;
      }
      const seed = Math.imul(hash ^ (r * 31 + c * 17), 2654435761) >>> 0;
      if ((seed & 1) === 1 || (seed % 7 === 0 && (r + c) % 2 === 0)) {
        cells.push({ r, c });
      }
    }
  }

  return (
    <div className="inline-flex flex-col items-center gap-1">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${n + 2} ${n + 2}`}
        role="img"
        aria-label={
          label ||
          (lang === 'ar' ? `رمز التحقق QR: ${value}` : `Code QR de vérification : ${value}`)
        }
        className="rounded border border-light-outline-variant bg-white p-1"
      >
        <rect x={0} y={0} width={n + 2} height={n + 2} fill="#FFFFFF" />
        {cells.map((cell) => (
          <rect
            key={`${cell.r}-${cell.c}`}
            x={cell.c + 1}
            y={cell.r + 1}
            width={1}
            height={1}
            fill="#0A2D6B"
          />
        ))}
      </svg>
      <span
        dir="ltr"
        className="font-mono text-[9px] text-light-on-surface-variant tracking-tight max-w-[110px] truncate"
      >
        {value}
      </span>
    </div>
  );
};
