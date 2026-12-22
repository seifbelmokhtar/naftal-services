import React, { useState } from 'react';
import { NAFTAL_LOGO_URL } from '../data/initialData';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'w-10 h-10 rounded-full object-cover bg-light-surface-container-lowest p-0.5',
  alt = 'Logo NAFTAL SERVICE',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        role="img"
        aria-label={alt}
        className={`inline-flex items-center justify-center rounded-full bg-brand-navy border-2 border-brand-gold text-brand-gold font-headline font-bold select-none ${className}`}
      >
        <svg viewBox="0 0 64 64" className="w-3/4 h-3/4" fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="28" stroke="#F5A800" strokeWidth="3" />
          <path d="M20 44V20L44 44V20" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }

  return (
    <img
      src={NAFTAL_LOGO_URL}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
