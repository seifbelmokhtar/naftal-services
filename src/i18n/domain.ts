import { Lang } from './types';

export const LANG_STORAGE_KEY = 'naftal_lang_v1';

export function getStoredLang(): Lang {
  if (typeof window === 'undefined') return 'fr';
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'ar' || raw === 'fr') return raw;
  } catch {
    // ignore storage access issues
  }
  return 'fr';
}

export function saveStoredLang(lang: Lang): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage access issues
  }
}

export function formatCurrencyDA(amount: number | undefined | null, lang: Lang = getStoredLang()): string {
  const num = Number(amount || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return lang === 'ar' ? `${num} د.ج` : `${num} DA`;
}

const CAT_AR: Record<string, string> = {
  Toutes: 'الكل',
  Lubrifiants: 'الزيوت ومواد التشحيم',
  Pneumatiques: 'الإطارات المطاطية',
  'GPL & Butane': 'غاز البترول المميع والبوتان',
  Batteries: 'البطاريات',
  Liquides: 'سوائل التبريد والتنظيف',
  Carburants: 'الوقود',
  'Lubrifiants & Carburants': 'الزيوت والوقود',
  'Lubrifiants & Liquides': 'الزيوت والسوائل',
};

const UNIT_AR: Record<string, string> = {
  'Bidon 5L': 'عبوة 5 لتر',
  'Bidon 2L': 'عبوة 2 لتر',
  'Bidon 1L': 'عبوة 1 لتر',
  'Bidon 20L': 'عبوة 20 لتر',
  'Bidon 24L': 'عبوة 24 لتر',
  'Flacon 1L': 'قارورة 1 لتر',
  'Pot 1kg': 'علبة 1 كغ',
  Unité: 'وحدة',
  Bouteille: 'قارورة غاز',
  Kit: 'طقم كامل',
  Litre: 'لتر',
  Pochette: 'حقيبة صيانة',
};

const ROLE_AR: Record<string, string> = {
  Administrateur: 'مدير النظام',
  'Employé commercial': 'موظف تجاري',
  Livreur: 'موزع / سائق التوصيل',
  Client: 'زبون',
  Visiteur: 'زائر',
};

const PROFIL_AR: Record<string, string> = {
  'Directeur': 'المدير',
  'Agent Commercial': 'عون تجاري',
  Livreur: 'موزع',
  'Client PVA': 'زبون نقطة بيع معتمدة (PVA)',
  'Client GL': 'زبون تسيير حر (GL)',
  'Client GD': 'زبون تسيير مباشر (GD)',
  'Station S/S GD': 'محطة خدمات S/S GD',
  'Client Entreprise': 'زبون مؤسسة',
  Client: 'زبون',
  'Administrateur (Directeur)': 'مدير النظام (المدير)',
  'Employé (Agent Commercial)': 'موظف (عون تجاري)',
  'PVA (Point de Vente Agréé)': 'زبون نقطة بيع معتمدة (PVA)',
  'GL (Gérance Libre)': 'زبون تسيير حر (GL)',
  'GD (Gestion Directe)': 'زبون تسيير مباشر (GD)',
  Entreprise: 'زبون مؤسسة',
};

const MODE_AR: Record<string, string> = {
  'Livraison à domicile': 'التوصيل إلى العنوان',
  'Retrait au dépôt': 'الاستلام من المستودع',
  'Retrait à l’annexe': 'الاستلام من الملحقة التجارية',
  "Retrait à l'annexe": 'الاستلام من الملحقة التجارية',
};

const PAYMENT_AR: Record<string, string> = {
  'Virement bancaire': 'تحويل بنكي',
  'Chèque certifié': 'صك مصادق عليه',
  'CIB / Edahabia': 'بطاقة CIB / الذهبية',
  'Paiement à la livraison': 'الدفع عند الاستلام',
  'Espèces (à la livraison)': 'نقداً عند التسليم',
  'En compte client': 'على حساب الزبون',
};

const DEPOT_AR: Record<string, string> = {
  'Dépôt Principal': 'المستودع الرئيسي',
  'Dépôt Salamandre': 'مستودع سالاماندر',
  'Dépôt Es-Sénia': 'مستودع السانية',
  'S/S GD R2736 MOSTAGANEM': 'محطة الخدمات S/S GD R2736 مستغانم',
  'CDS 2278 — Inventaire Comparé': 'المركز التجاري 2278 — الجرد المقارن',
};

const REGION_AR: Record<string, string> = {
  Toutes: 'الكل',
  Mostaganem: 'مستغانم',
  Oran: 'وهران',
  SBA: 'سيدي بلعباس',
  Relizane: 'غليزان',
  Alger: 'الجزائر العاصمة',
};

const LOCALITE_TYPE_AR: Record<string, string> = {
  PVA: 'نقطة بيع معتمدة PVA',
  GL: 'محطة تسيير حر GL',
  GD: 'محطة تسيير مباشر GD',
};

const AUDIT_ACTION_AR: Record<string, string> = {
  'Création commande': 'إنشاء طلبية',
  'Mouvement stock': 'حركة مخزون',
  'Validation & Facture': 'مصادقة وفاتورة',
  'Mise à jour commande': 'تحديث حالة الطلبية',
  'Paiement enregistré': 'تسجيل الدفع',
  'Affectation livreur': 'تعيين الموزع',
  'Planification livraison': 'جدولة التوصيل',
  'Clôture livraison': 'إتمام التوصيل',
  'Réclamation ouverte': 'فتح شكوى',
  'Réponse réclamation': 'الرد على الشكوى',
  'Avis client publié': 'نشر تقييم زبون',
  'Ajout fournisseur': 'إضافة مورد',
  'Statut fournisseur': 'حالة المورد',
  'Réinitialisation mot de passe': 'إعادة تعيين كلمة المرور',
  'Mot de passe oublié': 'نسيت كلمة المرور',
};

export function trCat(cat: string, lang: Lang): string {
  if (lang === 'fr') return cat;
  return CAT_AR[cat] ?? cat;
}

export function trUnit(unit: string, lang: Lang): string {
  if (lang === 'fr') return unit;
  return UNIT_AR[unit] ?? unit;
}

export function trRole(role: string, lang: Lang): string {
  if (lang === 'fr') return role;
  return ROLE_AR[role] ?? role;
}

export function trProfil(profil: string, lang: Lang): string {
  if (lang === 'fr') return profil;
  return PROFIL_AR[profil] ?? profil;
}

export function trOrderMode(mode: string, lang: Lang): string {
  if (lang === 'fr') return mode;
  return MODE_AR[mode] ?? mode;
}

export function trPaymentMethod(method: string, lang: Lang): string {
  if (lang === 'fr') return method;
  return PAYMENT_AR[method] ?? method;
}

export function trDepot(depot: string, lang: Lang): string {
  if (lang === 'fr') return depot;
  return DEPOT_AR[depot] ?? depot;
}

export function trRegion(region: string, lang: Lang): string {
  if (lang === 'fr') return region;
  return REGION_AR[region] ?? region;
}

export function trLocaliteType(type: string, lang: Lang): string {
  if (lang === 'fr') return type;
  return LOCALITE_TYPE_AR[type] ?? type;
}

export function trAuditAction(action: string, lang: Lang): string {
  if (lang === 'fr') return action;
  return AUDIT_ACTION_AR[action] ?? action;
}

const PRESET_DESC_AR: Record<string, string> = {
  'ADM-2278': 'إشراف شامل، إدارة المستخدمين، الأدوار، الكتالوج والتقارير',
  'EMP-2278': 'الطلبيات، الفواتير، مخزون CDS 2278 وتعيين الموزعين',
  'LIV-01': 'جولات التوصيل المعيّنة وتأكيد التسليم',
  N7619: 'الكتالوج، الطلبيات برمز OTP، المتابعة، الفواتير والشكاوى',
  C3454: 'تسيير حر · الطلبيات ومتابعة التزويد',
  R2736: 'الرمز الثانوي K2164 · التسيير المباشر مستغانم',
  R3121: 'الوحدة التجارية 831 (وهران) · تزويد المحطة',
};

export function trProfilePresetDesc(code: string, fallback: string, lang: Lang): string {
  if (lang === 'fr') return fallback;
  return PRESET_DESC_AR[code] ?? fallback;
}

const PAY_STATUT_AR: Record<string, string> = {
  'Payée': 'مدفوعة',
  'En attente': 'قيد الانتظار',
  'Échoué': 'فاشل',
  'Remboursé': 'مسترد',
};

export function trPayStatut(statut: string, lang: Lang): string {
  if (lang === 'fr') return statut;
  return PAY_STATUT_AR[statut] ?? statut;
}

const SUPPLIER_STATUS_AR: Record<string, string> = {
  Actif: 'نشط',
  Suspendu: 'معلق',
};

export function trSupplierStatus(statut: string, lang: Lang): string {
  if (lang === 'fr') return statut;
  return SUPPLIER_STATUS_AR[statut] ?? statut;
}

const DELIVERIES_STATUS_AR: Record<string, string> = {
  'Non assigné': 'غير معيّن',
  'À planifier': 'قيد الجدولة',
  'En tournée': 'في جولة التوصيل',
  Livrée: 'تم التسليم',
  'Échec livraison': 'فشل التوصيل',
};

export function trDeliveryStage(stage: string, lang: Lang): string {
  if (lang === 'fr') return stage;
  return DELIVERIES_STATUS_AR[stage] ?? stage;
}


const ANNEXE_AR: Record<string, string> = {
  'Annexe commerciale — Mostaganem (CDS 2278)': 'الملحقة التجارية — مستغانم (CDS 2278)',
  'Annexe commerciale — Mostaganem (Unité 822 / CDS 2278)': 'الملحقة التجارية — مستغانم (الوحدة 822 / CDS 2278)',
  'Annexe Oran Est (Unité 831)': 'ملحقة وهران شرق (الوحدة 831)',
  'Annexe Mostaganem': 'ملحقة مستغانم',
  'Unité 831 — Oran': 'الوحدة 831 — وهران',
};

export function trAnnexe(annexe: string, lang: Lang): string {
  if (lang === 'fr') return annexe;
  if (ANNEXE_AR[annexe]) return ANNEXE_AR[annexe];
  return annexe
    .replace('Annexe commerciale — Mostaganem', 'الملحقة التجارية — مستغانم')
    .replace('Annexe Mostaganem', 'ملحقة مستغانم')
    .replace('Unité ', 'الوحدة ');
}

const SUBCAT_AR: Record<string, string> = {
  'Huiles Sirghaz': 'زيوت سيرغاز',
  'Huiles moteur': 'زيوت المحركات',
  'Tourisme R15': 'سياحي R15',
  'Tourisme R13': 'سياحي R13',
  'Tourisme R14': 'سياحي R14',
  'Tourisme R16': 'سياحي R16',
  'Berline R17': 'سيارات سيدان R17',
  'SUV R18': 'دفع رباعي SUV R18',
  'SUV R16': 'دفع رباعي SUV R16',
  '4x4 / SUV': 'رباعي الدفع / SUV',
  Continental: 'كونتيننتال',
  Utilitaire: 'نفعية',
  Manutention: 'المناولة الصناعية',
  'Poids Lourd': 'الوزن الثقيل',
  Bouteilles: 'قوارير الغاز',
  Refroidissement: 'سائل التبريد',
  'Refroidissement G12': 'سائل التبريد G12',
  'Refroidissement G13': 'سائل التبريد G13',
  Entretien: 'العناية والصيانة',
  'Fût Flotte': 'عبوات الأساطيل',
  Démarrage: 'بطاريات التشغيل',
  'Prête à l’emploi': 'جاهزة للاستعمال',
  'Carburant auto': 'وقود السيارات',
  'Carburant diesel': 'وقود الديزل',
  Naftilia: 'نفطيليا',
  'Naftal Gamme': 'تشكيلة نفطال',
  Chelia: 'شيلية',
  Transmissions: 'نواقل الحركة',
  Industriel: 'صناعي',
  Graisses: 'الشحوم الصناعية',
  Récupération: 'الاسترجاع البيئي',
  Synthèse: 'زيوت اصطناعية',
  'Top Tec': 'توب تيك',
  'Boîte Auto': 'ناقل حركة أوتوماتيكي',
  'Boîte DCT': 'ناقل مزدوج القابض DCT',
  Magnatec: 'ماغناتيك',
  Edge: 'إيدج',
  Transmax: 'ترانسماكس',
  'Équipement GPL/C': 'تجهيزات غاز السيارات GPL/C',
  'Maintenance GPL': 'صيانة الغاز',
  Domestique: 'الاستعمال المنزلي',
  'Appareils Gaz': 'أجهزة الغاز',
  'Installation Gaz': 'توصيلات الغاز',
  'Sécurité Gaz': 'أمان الغاز',
  Sécurité: 'الوقاية والأمان',
};

export function trSubCat(sub: string, lang: Lang): string {
  if (lang === 'fr') return sub;
  return SUBCAT_AR[sub] ?? sub;
}

const CAT_DESC_AR: Record<string, string> = {
  'Naftilia, Chelia, Tassilia, Tiska, Tessala, Top Tec, Edge, Magnatec, Transmax':
    'نفطيليا، شيلية، تاسيليا، تيسكا، تيسالا، توب تيك، إيدج، ماغناتيك، ترانسماكس',
  'Tourisme R13–R18, Continental, 4x4/SUV, Utilitaire, Poids Lourd':
    'سياحي R13–R18، كونتيننتال، 4x4/SUV، نفعية، الوزن الثقيل',
  'Bouteilles B13 & 06 kg, Réchaud POP-1, Détendeurs, Inverseurs, Filtres GPL':
    'قوارير B13 و 06 كغ، موقد POP-1، منظمات الضغط، محولات، مصافي غاز',
  'Kits Batteries sèches 36/60/75/110/200 AH + Eau acidulée 1.28, Batterie humide 63 AH':
    'أطقم بطاريات جافة 36/60/75/110/200 أمبير + ماء حمضي 1.28، بطارية سائلة 63 أمبير',
  'Glaceol 2L/5L, Glaceol G12 & G13, Lave-glace, Shampoing auto, Eau déminéralisée':
    'غلاسيول 2 و 5 لتر، غلاسيول G12 و G13، سائل غسل الزجاج، شامبو السيارات، ماء منزوع المعادن',
  'Essence Sans Plomb, Gas Oil': 'بنزين بدون رصاص، مازوت (غاز أويل)',
};

export function trCategorySubs(subs: string, lang: Lang): string {
  if (lang === 'fr') return subs;
  return CAT_DESC_AR[subs] ?? subs;
}

const ROLE_DESC_AR: Record<string, string> = {
  admin: 'المدير: إدارة المستخدمين (الزبائن والموظفين)، الإحصائيات، الكتالوج، والإشراف العام على النظام.',
  commercial:
    'عون تجاري: معالجة الطلبيات (التحضير والتسليم)، تحديث المخزون، إصدار الفواتير وتقارير المبيعات.',
  livreur: 'عرض جولات التوصيل المخصصة وتحديث حالة التسليم ميدانياً.',
};

export function trRoleDesc(roleId: string, fallback: string, lang: Lang): string {
  if (lang === 'fr') return fallback;
  return ROLE_DESC_AR[roleId] ?? fallback;
}

const PERM_AR: Record<string, string> = {
  valider_commandes: 'المصادقة على الطلبيات والفوترة',
  gerer_stocks: 'تسيير المخزون والمستودعات',
  affecter_livreurs: 'تعيين الموزعين والتوصيل',
  gerer_catalogue: 'إدارة الكتالوج والمنتجات',
  gerer_utilisateurs: 'إدارة الحسابات والصلاحيات',
  traiter_reclamations: 'معالجة الشكاوى والردود',
};

export function trPerm(permKey: string, lang: Lang): string {
  const frMap: Record<string, string> = {
    valider_commandes: 'Valider les commandes & factures',
    gerer_stocks: 'Gérer les stocks & dépôts',
    affecter_livreurs: 'Affecter les livreurs',
    gerer_catalogue: 'Gérer le catalogue produits',
    gerer_utilisateurs: 'Gérer les comptes & rôles',
    traiter_reclamations: 'Traiter les réclamations',
  };
  if (lang === 'ar') return PERM_AR[permKey] ?? permKey;
  return frMap[permKey] ?? permKey;
}
