import { UserAccount } from '../types';
import { REAL_DEPOTS, REAL_LOCALITES } from './naftalCatalogAndNetwork';

const STAFF_ACCOUNTS: UserAccount[] = [
  {
    id: 1,
    code: 'ADM-2278',
    name: 'Karim Benali',
    email: 'k.benali@naftal-service.dz',
    tel: '0550 88 12 00',
    role: 'Administrateur',
    profilType: 'Directeur',
    annexe: 'Annexe commerciale — Mostaganem (CDS 2278)',
    adresse: 'Route de Mazagran, Mostaganem',
    actif: true,
  },
  {
    id: 2,
    code: 'EMP-2278',
    name: 'Nadia Mansouri',
    email: 'n.mansouri@naftal-service.dz',
    tel: '0554 19 63 22',
    role: 'Employé commercial',
    profilType: 'Agent Commercial',
    annexe: 'Annexe commerciale — Mostaganem (CDS 2278)',
    adresse: 'Annexe commerciale Mostaganem',
    actif: true,
  },
  {
    id: 3,
    code: 'EMP-2279',
    name: 'Amine Belhadj',
    email: 'a.belhadj@naftal-service.dz',
    tel: '041 51 89 12',
    role: 'Employé commercial',
    profilType: 'Agent Commercial',
    annexe: 'Annexe Oran Est (Unité 831)',
    adresse: 'Zone Industrielle Es-Sénia, Oran',
    actif: true,
  },
  {
    id: 4,
    code: 'LIV-01',
    name: 'Yacine Boudjemaa',
    email: 'y.boudjemaa@naftal-service.dz',
    tel: '0770 41 29 10',
    role: 'Livreur',
    profilType: 'Livreur',
    annexe: 'Annexe commerciale — Mostaganem (CDS 2278)',
    adresse: 'Dépôt Principal Mostaganem',
    actif: true,
  },
  {
    id: 5,
    code: 'LIV-02',
    name: 'Sofiane Khelifi',
    email: 's.khelifi@naftal-service.dz',
    tel: '0661 52 14 78',
    role: 'Livreur',
    profilType: 'Livreur',
    annexe: 'Annexe commerciale — Mostaganem (CDS 2278)',
    adresse: 'Dépôt Salamandre Mostaganem',
    actif: true,
  },
];

const LOCALITE_ACCOUNTS: UserAccount[] = REAL_LOCALITES.map((loc, idx) => {
  const domain =
    loc.type === 'PVA'
      ? 'pva-naftal.dz'
      : loc.type === 'GL'
      ? 'gl-naftal.dz'
      : 'gd-naftal.dz';
  return {
    id: 100 + idx,
    code: loc.code,
    codeSecondary: loc.codeSecondary,
    name: loc.nom,
    email: `${loc.code.toLowerCase()}@${domain}`,
    tel: `045 ${String(20 + (idx % 70)).padStart(2, '0')} ${String(10 + ((idx * 3) % 85)).padStart(2, '0')} ${String(12 + ((idx * 7) % 80)).padStart(2, '0')}`,
    role: 'Client',
    profilType: `Client ${loc.type}`,
    annexe: 'Annexe commerciale — Mostaganem (CDS 2278)',
    adresse: `${loc.nom}, Mostaganem`,
    actif: true,
  };
});

const existingCodes = new Set(LOCALITE_ACCOUNTS.map((a) => a.code));

const EXTRA_STATION_ACCOUNTS: UserAccount[] = REAL_DEPOTS.filter(
  (dep) => !existingCodes.has(dep.code)
).map((dep, idx) => ({
  id: 300 + idx,
  code: dep.code,
  name: dep.raisonSociale,
  email: `${dep.code.toLowerCase()}@station-naftal.dz`,
  tel: `045 ${String(30 + (idx % 60)).padStart(2, '0')} ${String(15 + ((idx * 5) % 80)).padStart(2, '0')} ${String(20 + ((idx * 9) % 75)).padStart(2, '0')}`,
  role: 'Client',
  profilType: 'Station S/S GD',
  annexe: `Unité ${dep.unite} — ${dep.region}`,
  adresse: `${dep.raisonSociale}, ${dep.region}`,
  actif: true,
}));

export const ALL_REAL_ACCOUNTS: UserAccount[] = [
  ...STAFF_ACCOUNTS,
  ...LOCALITE_ACCOUNTS,
  ...EXTRA_STATION_ACCOUNTS,
];

export const PROFILE_LOGIN_PRESETS: Array<{
  label: string;
  roleBadge: string;
  code: string;
  email: string;
  desc: string;
}> = [
  {
    label: 'Karim Benali',
    roleBadge: 'Administrateur (Directeur)',
    code: 'ADM-2278',
    email: 'k.benali@naftal-service.dz',
    desc: 'Supervision totale, utilisateurs, rôles, catalogue & rapports',
  },
  {
    label: 'Nadia Mansouri',
    roleBadge: 'Employé (Agent Commercial)',
    code: 'EMP-2278',
    email: 'n.mansouri@naftal-service.dz',
    desc: 'Commandes, factures, stocks CDS 2278 & affectation livreurs',
  },
  {
    label: 'Yacine Boudjemaa',
    roleBadge: 'Livreur',
    code: 'LIV-01',
    email: 'y.boudjemaa@naftal-service.dz',
    desc: 'Tournées assignées, confirmation & échec de livraison',
  },
  {
    label: 'PVA FIDAH SMAIN',
    roleBadge: 'Client PVA',
    code: 'N7619',
    email: 'n7619@pva-naftal.dz',
    desc: 'Catalogue, commandes OTP, suivi, factures & réclamations',
  },
  {
    label: 'S/S ZEBOUDJI BOUABDELLAH',
    roleBadge: 'Client GL',
    code: 'C3454',
    email: 'c3454@gl-naftal.dz',
    desc: 'Gérance Libre · Commandes & suivi approvisionnement',
  },
  {
    label: 'GD MOSTAGANEM',
    roleBadge: 'Client GD',
    code: 'R2736',
    email: 'r2736@gd-naftal.dz',
    desc: 'Code secondaire K2164 · Gestion Directe Mostaganem',
  },
  {
    label: 'S/S GD R3121 ARZEW',
    roleBadge: 'Station S/S GD',
    code: 'R3121',
    email: 'r3121@station-naftal.dz',
    desc: 'Unité commerciale 831 (Oran) · Approvisionnement station',
  },
];
