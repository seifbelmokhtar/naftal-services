import {
  ActiveUser,
  Claim,
  Delivery,
  NotificationItem,
  Order,
  PaymentRecord,
  Route,
  UserRole,
} from '../types';

export type CanonicalRoleKey =
  | 'directeur_admin'
  | 'agent_commercial'
  | 'livreur'
  | 'client_pva'
  | 'client_gl'
  | 'client_gd'
  | 'station_ss_gd'
  | 'visiteur';

export function getCanonicalRoleKey(
  user?: Pick<ActiveUser, 'authenticated' | 'role' | 'profilType'> | null
): CanonicalRoleKey {
  if (!user || !user.authenticated || user.role === 'Visiteur') return 'visiteur';
  if (user.role === 'Administrateur') return 'directeur_admin';
  if (user.role === 'Employé commercial') return 'agent_commercial';
  if (user.role === 'Livreur') return 'livreur';

  const pt = (user.profilType || '').toLowerCase();
  if (pt.includes('s/s gd') || pt.includes('station')) return 'station_ss_gd';
  if (pt.includes('gl') || pt.includes('gérance libre')) return 'client_gl';
  if (pt.includes('gd') || pt.includes('gestion directe')) return 'client_gd';
  return 'client_pva';
}

export const INTERNAL_ROUTES: Route[] = [
  'dashboard',
  'commandes',
  'commande-detail',
  'facture',
  'paiements',
  'livraisons',
  'reclamations',
  'avis',
  'stocks',
  'fournisseurs',
  'categories',
  'utilisateurs',
  'roles',
  'annexes',
  'rapports',
  'journal',
  'notifications',
  'profil',
  'database',
  'produit-form',
];

export function isStaffRole(roleOrUser: UserRole | Pick<ActiveUser, 'role'>): boolean {
  const role = typeof roleOrUser === 'string' ? roleOrUser : roleOrUser.role;
  return role === 'Administrateur' || role === 'Employé commercial';
}

export function isClientRole(roleOrUser: UserRole | Pick<ActiveUser, 'role'>): boolean {
  const role = typeof roleOrUser === 'string' ? roleOrUser : roleOrUser.role;
  return role === 'Client';
}

export function isRouteAllowedForRole(role: UserRole, route: Route): boolean {
  const publicRoutes: Route[] = [
    'accueil',
    'catalogue',
    'produit-detail',
    'panier',
    'connexion',
    'inscription',
    'localites',
    'depots',
    'schema',
    'suivi',
  ];

  // Livreur cannot access ordering cart/catalogue creation or directory internals
  if (role === 'Livreur') {
    if (route === 'panier' || route === 'localites' || route === 'depots' || route === 'schema') {
      return false;
    }
    return ['accueil', 'connexion', 'dashboard', 'livraisons', 'facture', 'notifications', 'profil'].includes(
      route
    );
  }

  if (publicRoutes.includes(route)) {
    if (isStaffRole(role) && route === 'panier') {
      return false;
    }
    if (role === 'Client' && ['localites', 'depots', 'schema'].includes(route)) {
      return false;
    }
    return true;
  }

  if (role === 'Visiteur') return false;
  if (role === 'Administrateur') return true;

  if (role === 'Employé commercial') {
    return ![
      'utilisateurs',
      'roles',
      'annexes',
      'categories',
      'database',
      'journal',
    ].includes(route);
  }

  if (role === 'Client') {
    return [
      'dashboard',
      'commandes',
      'commande-detail',
      'facture',
      'paiements',
      'reclamations',
      'avis',
      'notifications',
      'profil',
    ].includes(route);
  }

  return false;
}

export function extractClientCodeFromLabel(label: string | undefined | null): string {
  const raw = String(label || '').trim();
  if (!raw) return '';
  const parenMatch = raw.match(/\(([A-Za-z0-9_-]{2,24})\)\s*$/);
  if (parenMatch) return parenMatch[1].toUpperCase();
  const gdMatch = raw.match(/\b([RKCNB]\d{3,5})\b/i);
  if (gdMatch) return gdMatch[1].toUpperCase();
  return '';
}

export function recordBelongsToClient(
  recordClientCode: string | undefined | null,
  recordClientLabel: string | undefined | null,
  user: Pick<ActiveUser, 'authenticated' | 'role' | 'code' | 'name'>
): boolean {
  if (!user.authenticated || user.role !== 'Client') return false;
  const userCode = (user.code || '').trim().toUpperCase();
  if (!userCode) return false;

  const explicitCode = (recordClientCode || '').trim().toUpperCase();
  if (explicitCode) {
    return explicitCode === userCode;
  }

  const extracted = extractClientCodeFromLabel(recordClientLabel);
  if (extracted) {
    return extracted === userCode;
  }

  const cleanLabel = (recordClientLabel || '').trim().toLowerCase();
  const cleanName = (user.name || '').trim().toLowerCase();
  return Boolean(cleanName && cleanLabel === cleanName);
}

export function deliveryBelongsToDriver(
  delivery: Pick<Delivery, 'livreurCode' | 'livreur'>,
  user: Pick<ActiveUser, 'authenticated' | 'role' | 'code' | 'name'>
): boolean {
  if (!user.authenticated || user.role !== 'Livreur') return false;
  const userCode = (user.code || '').trim().toUpperCase();
  const explicit = (delivery.livreurCode || '').trim().toUpperCase();
  if (explicit && userCode) {
    return explicit === userCode;
  }
  const driverName = (delivery.livreur || '').trim().toLowerCase();
  const userName = (user.name || '').trim().toLowerCase();
  return Boolean(userName && driverName && driverName === userName);
}

export function filterOrdersForUser(orders: Order[], user: ActiveUser): Order[] {
  if (!user.authenticated || user.role === 'Visiteur') return [];
  if (isStaffRole(user.role)) return orders;
  if (user.role === 'Livreur') return [];
  return orders.filter((o) => recordBelongsToClient(o.clientCode, o.client, user));
}

export function filterPaymentsForUser(payments: PaymentRecord[], orders: Order[], user: ActiveUser): PaymentRecord[] {
  if (!user.authenticated || user.role === 'Visiteur') return [];
  if (isStaffRole(user.role)) return payments;
  if (user.role === 'Livreur') return [];
  const ownedOrderIds = new Set(filterOrdersForUser(orders, user).map((o) => o.id));
  return payments.filter(
    (p) => ownedOrderIds.has(p.orderId) || recordBelongsToClient(p.clientCode, p.client, user)
  );
}

export function filterDeliveriesForUser(deliveries: Delivery[], user: ActiveUser): Delivery[] {
  if (!user.authenticated || user.role === 'Visiteur') return [];
  if (isStaffRole(user.role)) return deliveries;
  if (user.role === 'Livreur') {
    return deliveries.filter((d) => deliveryBelongsToDriver(d, user));
  }
  return deliveries.filter((d) => recordBelongsToClient(d.clientCode, d.client, user));
}

export function filterClaimsForUser(claims: Claim[], user: ActiveUser): Claim[] {
  if (!user.authenticated || user.role === 'Visiteur' || user.role === 'Livreur') return [];
  if (isStaffRole(user.role)) return claims;
  return claims.filter((c) => recordBelongsToClient(c.clientCode, c.client, user));
}

export function filterNotificationsForUser(
  notifications: NotificationItem[],
  user: ActiveUser
): NotificationItem[] {
  if (!user.authenticated || user.role === 'Visiteur') return [];
  if (user.role === 'Administrateur') {
    return notifications.filter((n) => !n.targetRoles || n.targetRoles.includes('Administrateur'));
  }
  if (user.role === 'Employé commercial') {
    return notifications.filter(
      (n) => !n.targetRoles || n.targetRoles.includes('Employé commercial')
    );
  }
  if (user.role === 'Livreur') {
    const code = (user.code || '').trim().toUpperCase();
    return notifications.filter((n) => {
      if (n.targetLivreurCode) return n.targetLivreurCode.toUpperCase() === code;
      if (n.targetRoles && !n.targetRoles.includes('Livreur')) return false;
      const text = `${n.titre} ${n.msg}`.toLowerCase();
      return Boolean(user.name && text.includes(user.name.toLowerCase()));
    });
  }
  const userCode = (user.code || '').trim().toUpperCase();
  return notifications.filter((n) => {
    if (n.targetClientCode) return n.targetClientCode.toUpperCase() === userCode;
    if (n.targetRoles && !n.targetRoles.includes('Client')) return false;
    const text = `${n.titre} ${n.msg}`;
    if (userCode && text.toUpperCase().includes(userCode)) return true;
    return false;
  });
}
