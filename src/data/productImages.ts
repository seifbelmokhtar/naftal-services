import { Product } from '../types';

export const CATEGORY_IMAGES: Record<string, string> = {
  Lubrifiants: '/src/assets/images/naftal_naftilia_lubrifiant_1796757935666.jpg',
  Pneumatiques: '/src/assets/images/naftal_continental_pneu_1796757936861.jpg',
  'GPL & Butane': '/src/assets/images/naftal_butane_b13_1796757936325.jpg',
  Batteries: '/src/assets/images/naftal_batterie_kit_1796757936080.jpg',
  Liquides: '/src/assets/images/naftal_glaceol_liquide_1796757936783.jpg',
  Carburants: '/src/assets/images/naftal_station_carburant_1796757937045.jpg',
};

export function getCategoryImage(category: string): string {
  return CATEGORY_IMAGES[category] ?? CATEGORY_IMAGES.Lubrifiants;
}

export function getProductImage(product: Pick<Product, 'cat' | 'image'>): string {
  const custom = product.image?.trim();
  if (custom && !custom.includes('/src/assets/images/produit_')) {
    return custom;
  }
  return getCategoryImage(product.cat);
}
