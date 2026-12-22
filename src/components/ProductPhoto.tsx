import React, { useEffect, useState } from 'react';
import { getProductImage } from '../data/productImages';

interface ProductPhotoProps {
  nom: string;
  cat: string;
  icon: string;
  image?: string;
  className?: string;
  iconClassName?: string;
}

export const ProductPhoto: React.FC<ProductPhotoProps> = ({
  nom,
  cat,
  icon,
  image,
  className = 'w-full h-full object-cover',
  iconClassName = 'text-[42px]',
}) => {
  const src = getProductImage({ cat, image });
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
    <img
      src={src}
      alt={nom}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
