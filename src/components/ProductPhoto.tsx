import React, { useEffect, useState } from 'react';
import { extractProductSpecBadge, getProductImage } from '../data/productImages';

interface ProductPhotoProps {
  nom: string;
  cat: string;
  sub?: string;
  refCode?: string;
  icon: string;
  image?: string;
  showBadge?: boolean;
  className?: string;
  iconClassName?: string;
}

export const ProductPhoto: React.FC<ProductPhotoProps> = ({
  nom,
  cat,
  sub,
  refCode,
  icon,
  image,
  showBadge = false,
  className = 'w-full h-full object-cover',
  iconClassName = 'text-[42px]',
}) => {
  const src = getProductImage({ cat, nom, sub, ref: refCode, image });
  const badge = showBadge ? extractProductSpecBadge(nom, cat) : null;
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-light-surface-container-low text-brand-navy">
        <span className={`material-symbols-outlined ${iconClassName}`} aria-hidden="true">
          {icon}
        </span>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <img
        src={src}
        alt={nom}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={className}
      />
      {badge && (
        <span
          dir="ltr"
          className="absolute top-2 start-2 px-2 py-0.5 rounded bg-brand-navy/90 text-light-on-primary font-mono text-[11px] font-semibold tracking-tight shadow-sm"
        >
          {badge}
        </span>
      )}
    </div>
  );
};
