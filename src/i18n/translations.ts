import { Lang } from './types';

export interface TranslationPair {
  fr: string;
  ar: string;
}

export const TRANSLATIONS = {
  // Brand & Meta
  appTitle: {
    fr: 'NAFTAL SERVICE — Portail Commercial & Gestion',
    ar: 'نفطال سيرفيس — البوابة التجارية وإدارة الخدمات',
  },
  brandSubCds: {
    fr: 'Mostaganem · CDS 2278',
    ar: 'مستغانم · المركز التجاري 2278',
  },
  publicFooterLegal: {
    fr: 'NAFTAL SERVICE · Société Nationale de Commercialisation et de Distribution de Produits Pétroliers · Annexe Mostaganem (CDS 2278)',
    ar: 'نفطال سيرفيس · الشركة الوطنية لتسويق وتوزيع المواد البترولية · الملحقة التجارية مستغانم (CDS 2278)',
  },
  downloadLogo: {
    fr: 'Télécharger le logo',
    ar: 'تحميل الشعار',
  },
  systemArchLink: {
    fr: 'Architecture & rôles du système',
    ar: 'هيكلة وأدوار النظام',
  },

  // Language switcher
  switchToArabic: {
    fr: 'العربية',
    ar: 'العربية',
  },
  switchToFrench: {
    fr: 'Français',
    ar: 'Français',
  },
  langToggleAria: {
    fr: 'Passer la langue en arabe',
    ar: 'التبديل إلى اللغة الفرنسية',
  },

  // Navigation & Shells
  navHome: { fr: 'Accueil', ar: 'الرئيسية' },
  navCatalog: { fr: 'Catalogue', ar: 'الكتالوج' },
  navLocalites: { fr: 'Localités', ar: 'المناطق والعملاء' },
  navDepots: { fr: 'Stations & Dépôts', ar: 'المحطات والمستودعات' },
  navTrack: { fr: 'Suivi commandes', ar: 'تتبع الطلبيات' },
  navCart: { fr: 'Panier', ar: 'السلة' },
  navSwitchAccount: { fr: 'Changer', ar: 'تغيير الحساب' },
  navSwitchAccountFull: { fr: 'Changer de compte ({code})', ar: 'تبديل الحساب ({code})' },
  navLoginShort: { fr: 'Connexion', ar: 'دخول' },
  navLoginFull: { fr: 'Se connecter', ar: 'تسجيل الدخول' },
  navClientSpaceShort: { fr: 'Mon espace', ar: 'فضائي' },
  navClientSpaceFull: { fr: 'Mon espace client', ar: 'فضاء الزبون' },
  navDriverSpaceShort: { fr: 'Tournées', ar: 'التوصيلات' },
  navDriverSpaceFull: { fr: 'Espace livreur', ar: 'فضاء الموزع' },
  navAdminSpaceShort: { fr: 'Gestion', ar: 'الإدارة' },
  navAdminSpaceFull: { fr: 'Espace gestion', ar: 'فضاء الإدارة' },
  navLogout: { fr: 'Déconnexion', ar: 'تسجيل الخروج' },
  navPublicMenuAria: { fr: 'Navigation publique', ar: 'التنقل العام' },
  navSidebarAria: { fr: 'Navigation principale', ar: 'القائمة الرئيسية' },
  navOpenMenu: { fr: 'Menu de navigation', ar: 'قائمة التنقل' },
  navOpenSidebar: { fr: 'Ouvrir le menu latéral', ar: 'فتح القائمة الجانبية' },
  navCloseMenu: { fr: 'Fermer le menu', ar: 'إغلاق القائمة' },
  navPublicSite: { fr: 'Site public', ar: 'الموقع العام' },

  // Sidebar groups & links
  grpMain: { fr: 'Principal', ar: 'الرئيسية' },
  grpCommercial: { fr: 'Opérations & Commercial', ar: 'العمليات التجارية' },
  grpLogistics: { fr: 'Logistique & Réseau', ar: 'اللوجستيك والشبكة' },
  grpAdmin: { fr: 'Administration & Système', ar: 'الإدارة والنظام' },

  sideDashboard: { fr: 'Tableau de bord', ar: 'لوحة القيادة' },
  sideCatalog: { fr: 'Catalogue produits', ar: 'كتالوج المنتجات' },
  sideNotifications: { fr: 'Notifications', ar: 'الإشعارات' },
  sideProfile: { fr: 'Mon profil', ar: 'حسابي الشخصي' },
  sideMyOrders: { fr: 'Mes commandes', ar: 'طلبياتي' },
  sideOrders: { fr: 'Commandes', ar: 'الطلبيات' },
  sideMyInvoices: { fr: 'Mes factures (QR)', ar: 'فواتيري (QR)' },
  sideInvoices: { fr: 'Factures (QR)', ar: 'الفواتير (QR)' },
  sideMyPayments: { fr: 'Mes paiements', ar: 'مدفوعاتي' },
  sidePayments: { fr: 'Paiements', ar: 'المدفوعات' },
  sideMyClaims: { fr: 'Mes réclamations', ar: 'شكاواي' },
  sideClaims: { fr: 'Réclamations', ar: 'الشكاوى والمساعدة' },
  sideReviews: { fr: 'Avis & évaluations', ar: 'التقييمات والتعليقات' },
  sideMyDeliveries: { fr: 'Mes livraisons', ar: 'توصيلاتي' },
  sideDeliveries: { fr: 'Livraisons & Planning', ar: 'التسليم والجدولة' },
  sideStocks: { fr: 'Inventaire & Stocks', ar: 'الجرد والمخزون' },
  sideSuppliers: { fr: 'Fournisseurs', ar: 'الموردون' },
  sideLocalites: { fr: 'Localités PVA/GL/GD', ar: 'نقاط البيع PVA/GL/GD' },
  sideDepots: { fr: 'Stations S/S GD', ar: 'محطات الخدمات S/S GD' },
  sideCategories: { fr: 'Catégories', ar: 'الفئات' },
  sideUsers: { fr: 'Comptes & Utilisateurs', ar: 'المستخدمون والصلاحيات' },
  sideRoles: { fr: 'Rôles & permissions', ar: 'الأدوار والصلاحيات' },
  sideAnnexes: { fr: 'Annexes & dépôts', ar: 'الملحقات والمستودعات' },
  sideDatabase: { fr: 'Base de données (XAMPP)', ar: 'قاعدة البيانات (XAMPP)' },
  sideReports: { fr: 'Rapports & Exports', ar: 'التقارير والتصدير' },
  sideAudit: { fr: 'Journal des opérations', ar: 'سجل العمليات' },
  sideSchema: { fr: 'Schéma fonctionnel', ar: 'الهيكلة الوظيفية' },

  headerClientTitle: { fr: 'Espace Client NAFTAL', ar: 'فضاء الزبون — نفطال' },
  headerDriverTitle: { fr: 'Espace Livreur NAFTAL', ar: 'فضاء الموزع — نفطال' },
  headerStaffTitle: { fr: 'Gestion · Annexe Mostaganem', ar: 'الإدارة · الملحقة التجارية مستغانم' },
  headerRoleDirecteur: { fr: 'Direction Générale · CDS 2278', ar: 'الإدارة العامة · المركز التجاري 2278' },
  headerRoleAgent: { fr: 'Service Commercial · CDS 2278', ar: 'المصلحة التجارية · المركز 2278' },
  headerRoleDriver: { fr: 'Espace Livreur · Mes Tournées', ar: 'فضاء الموزع · جولات التوصيل' },
  headerRolePva: { fr: 'Espace Client PVA · Point de Vente Agréé', ar: 'فضاء زبون PVA · نقطة بيع معتمدة' },
  headerRoleGl: { fr: 'Espace Client GL · Gérance Libre', ar: 'فضاء زبون GL · تسيير حر' },
  headerRoleGd: { fr: 'Espace Client GD · Gestion Directe', ar: 'فضاء زبون GD · تسيير مباشر' },
  headerRoleSsGd: { fr: 'Espace Station S/S GD', ar: 'فضاء محطة الخدمات S/S GD' },

  // Shared UI Controls
  loadingView: { fr: 'Chargement de la vue...', ar: 'جاري تحميل الصفحة...' },
  errorTitle: { fr: "Une erreur d'affichage est survenue", ar: 'حدث خطأ أثناء عرض الصفحة' },
  errorDesc: {
    fr: 'Le portail NAFTAL SERVICE a rencontré un problème inattendu sur cette vue. Vos données enregistrées localement sont conservées.',
    ar: 'واجهت بوابة نفطال سيرفيس مشكلة غير متوقعة في هذه الصفحة. بياناتك المحفوظة محلياً لا تزال آمنة.',
  },
  errorReload: { fr: 'Recharger le portail', ar: 'إعادة تحميل البوابة' },
  errorRetry: { fr: 'Réessayer', ar: 'إعادة المحاولة' },
  confirmDefault: { fr: 'Confirmer', ar: 'تأكيد' },
  cancelDefault: { fr: 'Annuler', ar: 'إلغاء' },
  validFormat: { fr: 'Format valide', ar: 'صيغة صحيحة' },
  pwdStrengthLabel: { fr: 'Robustesse :', ar: 'قوة كلمة المرور:' },
  pwdCheckLen: { fr: '8+ caractères', ar: '8+ أحرف' },
  pwdCheckLetter: { fr: 'Lettre', ar: 'حرف' },
  pwdCheckDigit: { fr: 'Chiffre', ar: 'رقم' },
  pwdCheckUpperSymbol: { fr: 'Majuscule / symbole', ar: 'حرف كبير / رمز' },

  // Status badges
  stEnAttente: { fr: 'En attente', ar: 'في الانتظار' },
  stAcceptee: { fr: 'Confirmée', ar: 'مؤكدة' },
  stEnPreparation: { fr: 'En préparation', ar: 'قيد التحضير' },
  stPrete: { fr: 'Prête', ar: 'جاهزة' },
  stEnLivraison: { fr: 'En cours de livraison', ar: 'قيد التوصيل' },
  stLivree: { fr: 'Livrée', ar: 'تم التسليم' },
  stRefusee: { fr: 'Refusée', ar: 'مرفوضة' },
  stPayee: { fr: 'Payée', ar: 'مدفوعة' },
  stAAffecter: { fr: 'À affecter', ar: 'بانتظار التعيين' },
  stEnCours: { fr: 'En cours', ar: 'قيد المعالجة' },
  stTraitee: { fr: 'Traitée', ar: 'تمت المعالجة' },
  stEchec: { fr: 'Échec livraison', ar: 'فشل التوصيل' },

  // Common labels / actions
  allLabel: { fr: 'Toutes', ar: 'الكل' },
  allMasc: { fr: 'Tous', ar: 'الكل' },
  searchPlaceholder: { fr: 'Rechercher...', ar: 'بحث...' },
  save: { fr: 'Enregistrer', ar: 'حفظ' },
  add: { fr: 'Ajouter', ar: 'إضافة' },
  edit: { fr: 'Modifier', ar: 'تعديل' },
  close: { fr: 'Fermer', ar: 'إغلاق' },
  printBtn: { fr: 'Imprimer', ar: 'طباعة' },
  exportCsv: { fr: 'Exporter CSV / Excel', ar: 'تصدير CSV / Excel' },
  actionsCol: { fr: 'Actions', ar: 'الإجراءات' },
  statusCol: { fr: 'Statut', ar: 'الحالة' },
  dateCol: { fr: 'Date', ar: 'التاريخ' },
  clientCol: { fr: 'Client', ar: 'الزبون' },
  amountCol: { fr: 'Montant', ar: 'المبلغ' },
  methodCol: { fr: 'Méthode', ar: 'طريقة الدفع' },
  referenceCol: { fr: 'Référence', ar: 'المرجع' },
  orderCol: { fr: 'Commande', ar: 'الطلبية' },
  depotCol: { fr: 'Dépôt', ar: 'المستودع' },
  productCol: { fr: 'Produit', ar: 'المنتج' },
  qtyCol: { fr: 'Quantité', ar: 'الكمية' },
  unitPriceCol: { fr: 'Prix unitaire', ar: 'سعر الوحدة' },
  stockCol: { fr: 'Stock', ar: 'المخزون' },
  categoryCol: { fr: 'Catégorie', ar: 'الفئة' },
  phoneCol: { fr: 'Téléphone', ar: 'الهاتف' },
  emailCol: { fr: 'E-mail', ar: 'البريد الإلكتروني' },
  addressCol: { fr: 'Adresse', ar: 'العنوان' },
  annexeCol: { fr: 'Annexe', ar: 'الملحقة' },
  unitsWord: { fr: 'unités', ar: 'وحدة' },
  activeLabel: { fr: 'Actif', ar: 'نشط' },
  suspendedLabel: { fr: 'Suspendu', ar: 'معلق' },
  activateBtn: { fr: 'Activer', ar: 'تفعيل' },
  suspendBtn: { fr: 'Suspendre', ar: 'تعليق' },
  viewBtn: { fr: 'Voir', ar: 'عرض' },
  detailBtn: { fr: 'Détail', ar: 'التفاصيل' },
  invoiceBtn: { fr: 'Facture', ar: 'الفاتورة' },

  // AccueilView
  heroKicker: {
    fr: 'Annexe commerciale — Mostaganem (CDS 2278)',
    ar: 'الملحقة التجارية — مستغانم (CDS 2278)',
  },
  heroTitle: {
    fr: 'Plateforme officielle de commande et gestion commerciale NAFTAL SERVICE',
    ar: 'المنصة الرسمية للطلبيات والتسيير التجاري — نفطال سيرفيس',
  },
  heroDesc: {
    fr: 'Consultez les {prodCount} produits de l’Inventaire Comparé CDS 2278 (lubrifiants, pneumatiques, GPL/butane, batteries, liquides et carburants), commandez pour nos {locCount} clients locaux (PVA, GL, GD) et {depCount} stations S/S GD.',
    ar: 'تصفح {prodCount} منتجاً من الجرد المقارن CDS 2278 (الزيوت، الإطارات، غاز البوتان GPL، البطاريات، السوائل والوقود)، وقدّم الطلبيات لفائدة {locCount} زبوناً محلياً (PVA، GL، GD) و{depCount} محطة خدمات S/S GD.',
  },
  heroOrderBtn: { fr: 'Commander un produit', ar: 'طلب منتج' },
  heroTrackBtn: { fr: 'Suivre ma commande', ar: 'تتبع طلبيتي' },
  heroLocalitesBtn: { fr: '50 Localités PVA/GL/GD', ar: '50 نقطة بيع PVA/GL/GD' },
  heroDepotsBtn: { fr: '47 Stations S/S GD', ar: '47 محطة S/S GD' },
  heroLogoAlt: { fr: 'Emblème officiel NAFTAL SERVICE', ar: 'الشعار الرسمي لنفطال سيرفيس' },
  homeCatsTitle: { fr: 'Catégories NAFTAL (CDS 2278)', ar: 'فئات منتجات نفطال (CDS 2278)' },
  homeCatsCount: { fr: '{n} catégories disponibles', ar: '{n} فئات متوفرة' },
  homeCatsSubCount: { fr: '{n} produits disponibles', ar: '{n} منتجاً متوفراً' },
  homeFeaturedTitle: { fr: 'Produits les plus demandés', ar: 'المنتجات الأكثر طلباً' },
  homeSeeAllCatalog: { fr: 'Voir tout le catalogue →', ar: 'عرض كل الكتالوج' },
  homeOutOfStock: { fr: 'Rupture', ar: 'نفد المخزون' },
  homeInStock: { fr: '{n} en stock', ar: '{n} متوفر' },
  homeAddToCart: { fr: 'Ajouter', ar: 'أضف للسلة' },
  homeOrderFlowTitle: {
    fr: 'Circuit d’une commande commerciale NAFTAL SERVICE',
    ar: 'مسار معالجة الطلبية التجارية — نفطال سيرفيس',
  },
  homeStep1Title: { fr: '1. Sélection & Panier', ar: '1. الاختيار والسلة' },
  homeStep1Desc: {
    fr: 'Choix des produits pétroliers, lubrifiants ou GPL depuis le catalogue.',
    ar: 'اختيار المواد البترولية، الزيوت أو قوارير الغاز من الكتالوج.',
  },
  homeStep2Title: { fr: '2. Envoi (En attente)', ar: '2. الإرسال (في الانتظار)' },
  homeStep2Desc: {
    fr: 'Confirmation OTP et transmission à l’annexe commerciale.',
    ar: 'تأكيد برمز التحقق OTP وإرسال الطلبية إلى الملحقة التجارية.',
  },
  homeStep3Title: { fr: '3. Validation & Facture', ar: '3. المصادقة والفاتورة' },
  homeStep3Desc: {
    fr: 'Acceptation par l’employé, mise à jour du stock et facture QR.',
    ar: 'قبول الموظف التجاري، تحديث المخزون وإصدار الفاتورة برمز QR.',
  },
  homeStep4Title: { fr: '4. Livraison & Suivi', ar: '4. التسليم والتتبع' },
  homeStep4Desc: {
    fr: 'Planification du créneau, affectation livreur et notifications en direct.',
    ar: 'تحديد موعد التوصيل، تعيين الموزع وإرسال إشعارات فورية للزبون.',
  },

  // CatalogueView
  catTitle: { fr: 'Catalogue des produits — CDS 2278', ar: 'كتالوج المنتجات — CDS 2278' },
  catSubtitle: {
    fr: '{filtered} produit(s) affiché(s) sur {total} références de l’Inventaire Comparé NAFTAL SERVICE.',
    ar: 'عرض {filtered} منتج من أصل {total} مرجعاً في الجرد المقارن لنفطال سيرفيس.',
  },
  catSearchPlaceholder: {
    fr: 'Rechercher par nom, référence ou sous-catégorie (ex: SIRGHAZ, 195/65, B13, GLACEOL)...',
    ar: 'ابحث بالاسم أو المرجع أو الفئة الفرعية (مثال: SIRGHAZ، 195/65، B13، GLACEOL)...',
  },
  catSortDefault: { fr: 'Tri par défaut', ar: 'الترتيب الافتراضي' },
  catSortAsc: { fr: 'Prix croissant', ar: 'السعر: من الأقل إلى الأعلى' },
  catSortDesc: { fr: 'Prix décroissant', ar: 'السعر: من الأعلى إلى الأقل' },
  catSortName: { fr: 'Nom A–Z', ar: 'الاسم أبجدياً' },
  catNewProduct: { fr: 'Nouveau produit', ar: 'إضافة منتج جديد' },
  catEmptyTitle: { fr: 'Aucun produit trouvé', ar: 'لم يتم العثور على أي منتج' },
  catEmptyDesc: {
    fr: 'Aucun article ne correspond à votre recherche « {q} ».',
    ar: 'لا يوجد أي منتج يطابق بحثك « {q} ».',
  },
  catResetFilters: { fr: 'Réinitialiser les filtres', ar: 'إعادة ضبط الفلاتر' },
  catDetailsBtn: { fr: 'Détails', ar: 'التفاصيل' },
  catAddBtn: { fr: 'Ajouter', ar: 'أضف' },

  // ProduitDetailView
  prodBackToCatalog: { fr: 'Retour au catalogue', ar: 'العودة إلى الكتالوج' },
  prodRefPrefix: { fr: 'Réf.', ar: 'المرجع' },
  prodUnitLabel: { fr: 'Unité : {u}', ar: 'الوحدة: {u}' },
  prodAvailableLabel: { fr: 'Disponible : {n}', ar: 'الكمية المتوفرة: {n}' },
  prodInStockBadge: { fr: '{n} unités en stock', ar: '{n} وحدة متوفرة في المخزون' },
  prodOutOfStockBadge: { fr: 'Rupture temporaire', ar: 'نفد مؤقتاً من المخزون' },
  prodOrderQty: { fr: 'Quantité à commander', ar: 'الكمية المطلوبة' },
  prodAddCart: { fr: 'Ajouter au panier', ar: 'إضافة إلى السلة' },
  prodBuyNow: { fr: 'Commander maintenant', ar: 'اطلب الآن' },
  prodReviewsTitle: { fr: 'Avis des clients ({n})', ar: 'تقييمات وآراء الزبائن ({n})' },
  prodNoReviews: { fr: 'Aucun avis enregistré pour ce produit.', ar: 'لا توجد تقييمات مسجلة لهذا المنتج بعد.' },
  prodLeaveReviewTitle: { fr: 'Laisser un avis sur ce produit', ar: 'أضف تقييمك لهذا المنتج' },
  prodRatingLabel: { fr: 'Note attribuée', ar: 'التقييم' },
  prodStars: { fr: '{n} étoiles', ar: '{n} نجوم' },
  prodStarSingle: { fr: '1 étoile', ar: 'نجمة واحدة' },
  prodCommentLabel: { fr: 'Votre commentaire', ar: 'تعليقك' },
  prodCommentPlaceholder: {
    fr: 'Qualité du produit, conditionnement, délai de livraison...',
    ar: 'جودة المنتج، التغليف، سرعة التوصيل...',
  },
  prodPublishReview: { fr: 'Publier mon avis', ar: 'نشر التقييم' },
  prodSimilarTitle: { fr: 'Produits similaires', ar: 'منتجات مشابهة' },

  // PanierView
  cartTitle: { fr: 'Mon panier & Validation de commande', ar: 'سلة المشتريات وتأكيد الطلبية' },
  cartEmptyTitle: { fr: 'Votre panier est vide', ar: 'سلة المشتريات فارغة' },
  cartEmptyDesc: {
    fr: 'Parcourez le catalogue NAFTAL SERVICE pour ajouter des produits à votre commande.',
    ar: 'تصفح كتالوج نفطال سيرفيس لإضافة المنتجات إلى طلبيتك.',
  },
  cartSeeCatalog: { fr: 'Voir le catalogue', ar: 'تصفح الكتالوج' },
  cartRemove: { fr: 'Supprimer', ar: 'حذف' },
  cartSubtotal: { fr: 'Sous-total', ar: 'المجموع' },
  cartSummaryTitle: { fr: 'Validation & Paiement', ar: 'التحقق والدفع' },
  cartItemsLabel: { fr: 'Articles', ar: 'عدد المواد' },
  cartClientLabel: { fr: 'Client / Station', ar: 'الزبون / المحطة' },
  cartClientNameLabel: { fr: 'Nom ou raison sociale du client', ar: 'اسم الزبون أو المؤسسة' },
  cartClientPlaceholder: { fr: 'Nom complet ou raison sociale', ar: 'الاسم الكامل أو اسم المؤسسة' },
  cartModeLabel: { fr: 'Mode de réception', ar: 'طريقة الاستلام' },
  cartPaymentLabel: { fr: 'Mode de paiement', ar: 'طريقة الدفع' },
  cartAddressLabel: { fr: 'Adresse complète de livraison', ar: 'عنوان التسليم الكامل' },
  cartAddressPlaceholder: { fr: 'Ex. Route Nationale 11, Mostaganem', ar: 'مثال: الطريق الوطني 11، مستغانم' },
  cartEmailOtpLabel: { fr: 'E-mail pour code OTP de confirmation', ar: 'البريد الإلكتروني لرمز التحقق OTP' },
  cartTotalLabel: { fr: 'Total TTC', ar: 'المبلغ الإجمالي' },
  cartSubmitBtn: { fr: 'Passer la commande (Envoi OTP)', ar: 'إرسال الطلبية (برمز OTP)' },
  cartLoginToSubmit: { fr: 'Se connecter pour passer commande', ar: 'تسجيل الدخول لإرسال الطلبية' },
  cartOtpTitle: { fr: 'Confirmation par code OTP', ar: 'التأكيد عبر رمز التحقق OTP' },
  cartOtpDesc: {
    fr: 'Un code de sécurité à 6 chiffres a été envoyé à {email}.',
    ar: 'تم إرسال رمز أمان مكون من 6 أرقام إلى البريد {email}.',
  },
  cartOtpSentNotice: {
    fr: 'Un code de confirmation à 6 chiffres valable 10 minutes a été émis par le serveur pour votre commande.',
    ar: 'تم إصدار رمز تأكيد مكون من 6 أرقام صالح لمدة 10 دقائق من الخادم لطلبيتك.',
  },
  cartOtpInputLabel: { fr: 'Saisir le code à 6 chiffres', ar: 'أدخل الرمز المكون من 6 أرقام' },
  cartOtpWrong: {
    fr: 'Code OTP incorrect ou expiré. Saisissez le code à 6 chiffres reçu.',
    ar: 'رمز التحقق غير صحيح أو منتهي الصلاحية. يرجى إدخال الرمز المكون من 6 أرقام.',
  },
  cartOtpResend: { fr: 'Renvoyer un code', ar: 'إعادة إرسال الرمز' },
  cartOtpConfirm: { fr: 'Confirmer la commande', ar: 'تأكيد الطلبية' },

  // SuiviCommandesView
  trackTitle: { fr: 'Suivi en temps réel d’une commande', ar: 'تتبع حالة الطلبية مباشرة' },
  trackSubtitle: {
    fr: 'Consultez la progression exacte de votre demande : En attente → Confirmée → En préparation → En livraison → Livrée.',
    ar: 'تابع مراحل معالجة طلبيتك خطوة بخطوة: في الانتظار ← مؤكدة ← قيد التحضير ← قيد التوصيل ← تم التسليم.',
  },
  trackSearchPlaceholder: { fr: 'Référence commande (ex: CMD-2026-0412)', ar: 'رقم الطلبية (مثال: CMD-2026-0412)' },
  trackSearchBtn: { fr: 'Rechercher', ar: 'بحث' },
  trackNotFound: { fr: 'Aucune commande trouvée avec cette référence.', ar: 'لم يتم العثور على أي طلبية بهذا الرقم.' },
  trackOrderHeading: { fr: 'Commande {id}', ar: 'الطلبية {id}' },
  trackViewInvoice: { fr: 'Voir Facture QR', ar: 'عرض الفاتورة QR' },
  trackDetailsLink: { fr: 'Détails', ar: 'التفاصيل' },
  trackStep1: { fr: 'En attente', ar: 'في الانتظار' },
  trackStep2: { fr: 'Confirmée', ar: 'مؤكدة' },
  trackStep3: { fr: 'En préparation', ar: 'قيد التحضير' },
  trackStep4: { fr: 'Prête', ar: 'جاهزة' },
  trackStep5: { fr: 'En livraison', ar: 'قيد التوصيل' },
  trackStep6: { fr: 'Livrée', ar: 'تم التسليم' },
  trackRefusedReason: { fr: 'Motif du refus : {reason}', ar: 'سبب الرفض: {reason}' },
  trackClientSummary: { fr: 'Client : {client} · Date : {date}', ar: 'الزبون: {client} · التاريخ: {date}' },
  trackModeSummary: { fr: 'Mode : {mode} · Paiement : {pay} · Total : {total}', ar: 'الاستلام: {mode} · الدفع: {pay} · الإجمالي: {total}' },
  trackRecentClient: { fr: 'Mes commandes récentes', ar: 'طلبياتي الأخيرة' },
  trackRecentStaff: { fr: 'Commandes récentes du portail', ar: 'أحدث الطلبيات في البوابة' },

  // ConnexionView
  loginTitle: { fr: 'Connexion au portail NAFTAL SERVICE', ar: 'تسجيل الدخول إلى بوابة نفطال سيرفيس' },
  loginSubtitle: {
    fr: 'Saisissez votre code client / employé (ex: ADM-2278, EMP-2278, LIV-01, N7619) ou votre e-mail et votre mot de passe.',
    ar: 'أدخل رمز الزبون أو الموظف (مثال: ADM-2278، EMP-2278، LIV-01، N7619) أو بريدك الإلكتروني وكلمة المرور.',
  },
  loginIdLabel: { fr: 'Code compte ou adresse e-mail', ar: 'رمز الحساب أو البريد الإلكتروني' },
  loginIdPlaceholder: { fr: 'Ex: ADM-2278, N7619 ou k.benali@naftal-service.dz', ar: 'مثال: ADM-2278 أو N7619 أو البريد الإلكتروني' },
  loginPwdLabel: { fr: 'Mot de passe', ar: 'كلمة المرور' },
  loginForgotLink: { fr: 'Mot de passe oublié ?', ar: 'نسيت كلمة المرور؟' },
  loginSubmitBtn: { fr: 'Se connecter', ar: 'تسجيل الدخول' },
  loginNoAccount: { fr: 'Pas encore de compte ?', ar: 'ليس لديك حساب بعد؟' },
  loginCreateAccount: { fr: 'Créer un compte client', ar: 'إنشاء حساب زبون جديد' },
  loginProfilesTitle: { fr: 'Profils & rôles système', ar: 'الحسابات والأدوار التجريبية السريعة' },
  loginProfilesDesc: {
    fr: 'Sélectionnez un profil réel pour basculer instantanément ou pré-remplir le formulaire :',
    ar: 'اختر حساباً حقيقياً لتسجيل الدخول الفوري أو ملء النموذج تلقائياً:',
  },
  loginInstantBtn: { fr: 'Accès direct', ar: 'دخول مباشر' },
  loginFillBtn: { fr: 'Sélectionner', ar: 'اختيار' },
  loginLocalitesTitle: { fr: 'Répertoire — 50 Clients locaux (PVA, GL, GD)', ar: 'دليل الزبائن — 50 زبوناً محلياً (PVA، GL، GD)' },
  loginSearchLocPlaceholder: { fr: 'Filtrer par code (N7619, R2736...) ou nom', ar: 'ابحث بالرمز (N7619، R2736...) أو الاسم' },
  loginSecurityNotice: {
    fr: 'Authentification sécurisée par mot de passe personnel. Aucun accès sans mot de passe n’est autorisé.',
    ar: 'مصادقة آمنة بكلمة المرور الشخصية. لا يُسمح بأي دخول دون كلمة مرور.',
  },

  // Forgot Password modal
  forgotTitle: { fr: 'Mot de passe oublié — Récupération OTP', ar: 'نسيت كلمة المرور — استرجاع عبر رمز OTP' },
  forgotDesc: {
    fr: 'Saisissez votre code client/employé (ex: N7619, EMP-2278) ou votre e-mail pour recevoir un code de vérification à 6 chiffres.',
    ar: 'أدخل رمز الزبون/الموظف (مثال: N7619، EMP-2278) أو بريدك الإلكتروني لاستلام رمز تحقق من 6 أرقام.',
  },
  forgotLookupBtn: { fr: 'Envoyer le code de vérification', ar: 'إرسال رمز التحقق' },
  forgotOtpSentNotice: {
    fr: 'Si un compte actif correspond à cet identifiant, un code OTP valable 10 minutes a été émis.',
    ar: 'إذا كان هناك حساب نشط مطابق لهذا المعرّف، فقد تم إصدار رمز OTP صالح لمدة 10 دقائق.',
  },
  forgotOtpLabel: { fr: 'Code de vérification à 6 chiffres', ar: 'رمز التحقق المكون من 6 أرقام' },
  forgotNewPwdLabel: { fr: 'Nouveau mot de passe', ar: 'كلمة المرور الجديدة' },
  forgotConfirmPwdLabel: { fr: 'Confirmer le mot de passe', ar: 'تأكيد كلمة المرور' },
  forgotVerifyInvalid: {
    fr: 'Code de vérification à 6 chiffres invalide.',
    ar: 'رمز التحقق المكون من 6 أرقام غير صحيح.',
  },
  forgotConfirmBtn: { fr: 'Réinitialiser le mot de passe', ar: 'تعيين كلمة المرور الجديدة' },

  // InscriptionView
  regTitle: { fr: 'Créer un compte client NAFTAL SERVICE', ar: 'إنشاء حساب زبون جديد — نفطال سيرفيس' },
  regSubtitle: {
    fr: 'Ouvrez un compte PVA, GL, GD, Station S/S GD ou Entreprise pour commander directement depuis le catalogue.',
    ar: 'افتح حساباً (PVA، GL، GD، محطة S/S GD أو مؤسسة) للطلب مباشرة من الكتالوج التجاري.',
  },
  regAccountType: { fr: 'Type de compte / Profil', ar: 'نوع الحساب / الصفة' },
  regTypeOpt1: { fr: 'PVA (Point de Vente Agréé)', ar: 'PVA (نقطة بيع معتمدة)' },
  regTypeOpt2: { fr: 'GL (Gérance Libre)', ar: 'GL (تسيير حر)' },
  regTypeOpt3: { fr: 'GD (Gestion Directe)', ar: 'GD (تسيير مباشر)' },
  regTypeOpt4: { fr: 'Station S/S GD', ar: 'محطة خدمات S/S GD' },
  regTypeOpt5: { fr: 'Client Entreprise', ar: 'زبون مؤسسة' },
  regCodeOpt: { fr: 'Code compte (optionnel)', ar: 'رمز الحساب (اختياري)' },
  regCodePlaceholder: { fr: 'Ex: N8801 (auto-généré si vide)', ar: 'مثال: N8801 (يُنشأ تلقائياً إن تُرك فارغاً)' },
  regNameLabel: { fr: 'Nom complet ou raison sociale', ar: 'الاسم الكامل أو التسمية التجارية' },
  regEmailLabel: { fr: 'Adresse e-mail', ar: 'البريد الإلكتروني' },
  regPhoneLabel: { fr: 'Téléphone', ar: 'رقم الهاتف' },
  regAnnexeLabel: { fr: 'Annexe de rattachement', ar: 'الملحقة التجارية التابع لها' },
  regAddressLabel: { fr: 'Adresse complète', ar: 'العنوان الكامل' },
  regPwdLabel: { fr: 'Mot de passe', ar: 'كلمة المرور' },
  regPwdConfirmLabel: { fr: 'Confirmer le mot de passe', ar: 'تأكيد كلمة المرور' },
  regSubmitBtn: { fr: 'Créer mon compte', ar: 'إنشاء الحساب' },
  regAlreadyAccount: { fr: 'Déjà inscrit ?', ar: 'لديك حساب مسبقاً؟' },
  regLoginLink: { fr: 'Se connecter', ar: 'تسجيل الدخول' },

  // Dashboard
  dashClientTitle: { fr: 'Mon espace client — {name}', ar: 'فضاء الزبون — {name}' },
  dashDriverTitle: { fr: 'Espace Livreur — Mes tournées ({name})', ar: 'فضاء الموزع — جولات التوصيل ({name})' },
  dashStaffTitle: { fr: 'Tableau de bord commercial — {annexe}', ar: 'لوحة القيادة التجارية — {annexe}' },
  dashCodeProfil: { fr: 'Code : {code} · Profil : {profil}', ar: 'الرمز: {code} · الصفة: {profil}' },
  dashNewOrder: { fr: 'Nouvelle commande', ar: 'طلبية جديدة' },
  dashTrackOrder: { fr: 'Suivre une commande', ar: 'تتبع طلبية' },
  dashAssignedDeliveries: { fr: 'Livraisons affectées', ar: 'التوصيلات المسندة' },
  dashInProgress: { fr: 'En cours', ar: 'قيد التنفيذ' },
  dashCompleted: { fr: 'Clôturées', ar: 'مكتملة' },
  dashUnreadNotifs: { fr: 'Notifications non lues', ar: 'إشعارات غير مقروءة' },
  dashAssignedListTitle: { fr: 'Mes tournées assignées', ar: 'جولات التوصيل المسندة إليّ' },
  dashSeeAllDeliveries: { fr: 'Tout gérer →', ar: 'عرض الكل' },
  dashClientOrdersCount: { fr: 'Mes commandes', ar: 'طلبياتي' },
  dashClientPendingCount: { fr: 'En attente de validation', ar: 'بانتظار المصادقة' },
  dashClientInvoicesPaid: { fr: 'Factures payées', ar: 'الفواتير المدفوعة' },
  dashClientTotalSpent: { fr: 'Total achats cumulés', ar: 'إجمالي المشتريات' },
  dashClientQuickActions: { fr: 'Raccourcis espace client', ar: 'روابط سريعة لفضاء الزبون' },
  dashClientRecentOrders: { fr: 'Mes dernières commandes', ar: 'أحدث طلبياتي' },
  dashStaffRevenue: { fr: 'Chiffre d’affaires validé', ar: 'رقم الأعمال المصادق عليه' },
  dashStaffPendingOrders: { fr: 'Commandes en attente', ar: 'طلبيات في الانتظار' },
  dashStaffLowStock: { fr: 'Alertes seuil bas', ar: 'تنبيهات نقص المخزون' },
  dashStaffActiveClients: { fr: 'Clients / Stations', ar: 'الزبائن والمحطات' },
  dashRecentOrdersTitle: { fr: 'Dernières commandes à traiter', ar: 'أحدث الطلبيات للمعالجة' },
  dashLowStockAlertTitle: { fr: 'Produits sous le seuil critique (< 20 unités)', ar: 'منتجات تحت عتبة المخزون الحرجة (< 20 وحدة)' },
  dashManageStocks: { fr: 'Gérer les stocks →', ar: 'إدارة المخزون' },
  dashAllStocksOk: { fr: 'Tous les niveaux de stock sont conformes.', ar: 'جميع مستويات المخزون جيدة ومستقرة.' },

  // Commandes & CommandeDetail & Facture
  ordersTitleClient: { fr: 'Mes commandes', ar: 'طلبياتي الحالية والسابقة' },
  ordersTitleStaff: { fr: 'Traitement des commandes', ar: 'معالجة ومتابعة الطلبيات' },
  ordersFilterAll: { fr: 'Toutes', ar: 'الكل' },
  ordersSearchPlaceholder: { fr: 'Rechercher par ID ou client...', ar: 'ابحث برقم الطلبية أو اسم الزبون...' },
  ordersModeCol: { fr: 'Mode', ar: 'الاستلام' },
  ordersRefuseReasonPlaceholder: { fr: 'Motif du refus...', ar: 'سبب الرفض...' },
  ordersAcceptBtn: { fr: 'Accepter', ar: 'قبول' },
  ordersRefuseBtn: { fr: 'Refuser', ar: 'رفض' },
  ordersPrepBtn: { fr: 'En préparation', ar: 'قيد التحضير' },
  ordersReadyBtn: { fr: 'Prête', ar: 'جاهزة' },
  ordersShipBtn: { fr: 'En livraison', ar: 'في التوصيل' },
  ordersDeliverBtn: { fr: 'Livrée', ar: 'تم التسليم' },
  ordersConfirmRefuseTitle: { fr: 'Confirmer le refus de la commande {id}', ar: 'تأكيد رفض الطلبية {id}' },
  ordersConfirmRefuseDesc: {
    fr: 'Le stock des articles commandés sera automatiquement réintégré et le client recevra une notification avec le motif : « {reason} ».',
    ar: 'سيتم إرجاع كميات المنتجات إلى المخزون تلقائياً وتبليغ الزبون بالرفض مع السبب: « {reason} ».',
  },
  ordersDefaultRefuseReason: { fr: 'Stock insuffisant ou demande incomplète', ar: 'نقص في المخزون أو بيانات غير مكتملة' },

  orderDetailBack: { fr: 'Retour aux commandes', ar: 'العودة إلى الطلبيات' },
  orderDetailTitle: { fr: 'Commande {id}', ar: 'تفاصيل الطلبية {id}' },
  orderDetailPrintInvoice: { fr: 'Facture & Bon QR', ar: 'الفاتورة ووصل التسليم QR' },
  orderDetailWorkflow: { fr: 'Actions commerciales sur cette commande', ar: 'الإجراءات التجارية على الطلبية' },
  orderDetailRecordPay: { fr: 'Valider le paiement', ar: 'تأكيد وتسجيل الدفع' },
  orderDetailItemsTitle: { fr: 'Lignes de commande', ar: 'تفاصيل المواد المطلوبة' },

  invoiceDocTypeInvoice: { fr: 'Facture commerciale', ar: 'فاتورة تجارية' },
  invoiceDocTypeBl: { fr: 'Bon de livraison officiel', ar: 'وصل تسليم رسمي' },
  invoiceSelectOrder: { fr: 'Commande :', ar: 'الطلبية:' },
  invoiceCompanyName: { fr: 'NAFTAL SERVICE — ANNEXE COMMERCIALE MOSTAGANEM', ar: 'نفطال سيرفيس — الملحقة التجارية مستغانم' },
  invoiceCompanyMeta: {
    fr: 'Centre de Distribution CDS 2278 · Route de Mazagran, Mostaganem · RC 16/00-0012345B26',
    ar: 'مركز التوزيع CDS 2278 · طريق مزغران، مستغانم · السجل التجاري 16/00-0012345B26',
  },
  invoiceQrVerifyHint: {
    fr: 'Scannez pour vérifier l’authenticité ({code})',
    ar: 'امسح الرمز للتحقق من صحة الوثيقة ({code})',
  },
  invoiceBilledTo: { fr: 'Client facturé', ar: 'مفوترة لفائدة الزبون' },
  invoiceDeliveredTo: { fr: 'Destinataire de livraison', ar: 'المستلم عند التسليم' },
  invoicePaymentInfo: { fr: 'Conditions & Règlement', ar: 'شروط الدفع والتسليم' },
  invoiceSubtotalHT: { fr: 'Total HT', ar: 'المبلغ قبل الضريبة HT' },
  invoiceVat: { fr: 'TVA (19% incluse dans PU)', ar: 'الرسم على القيمة المضافة (مدمج 19%)' },
  invoiceTotalTTC: { fr: 'Net à payer TTC', ar: 'الصافي للدفع TTC' },
  invoiceSignatureStaff: { fr: 'Visa Service Commercial (CDS 2278)', ar: 'تأشيرة المصلحة التجارية (CDS 2278)' },
  invoiceSignatureClient: { fr: 'Cachet & Signature Client / Réceptionnaire', ar: 'ختم وتوقيع الزبون / المستلم' },

  // OperationsViews (Livraisons, Stocks, Reclamations, Notifications)
  delivTitle: { fr: 'Livraisons & Planification des tournées', ar: 'إدارة التسليم وتخطيط جولات التوصيل' },
  delivViewList: { fr: 'Liste des tournées', ar: 'قائمة الجولات' },
  delivViewCal: { fr: 'Planning calendrier', ar: 'المخطط الزمني (التقويم)' },
  delivPrevDate: { fr: 'Date prévue', ar: 'تاريخ التسليم المقرر' },
  delivSlot: { fr: 'Créneau horaire', ar: 'الفترة الزمنية' },
  delivDriver: { fr: 'Livreur', ar: 'الموزع' },
  delivSelectDriver: { fr: 'Sélectionner un livreur...', ar: 'اختر موزعاً...' },
  delivAssignBtn: { fr: 'Affecter', ar: 'تعيين' },
  delivPlanBtn: { fr: 'Planifier', ar: 'جدولة' },
  delivMarkDoneBtn: { fr: 'Confirmer livrée', ar: 'تأكيد التسليم' },
  delivFailBtn: { fr: 'Signaler échec', ar: 'إبلاغ عن فشل' },
  delivFailMotifPh: { fr: 'Motif d’échec (absent, adresse fermée...)', ar: 'سبب فشل التوصيل (الزبون غائب، المحل مغلق...)' },
  delivFailConfirmBtn: { fr: 'Enregistrer échec', ar: 'تأكيد الفشل' },
  dashFailedDeliveries: { fr: 'Échecs signalés', ar: 'حالات فشل' },
  delivNoAssigned: { fr: 'Aucune livraison ne correspond à votre filtre.', ar: 'لا توجد أي عملية توصيل مطابقة.' },

  stocksTitle: { fr: 'Inventaire Comparé & Gestion des Stocks (CDS 2278)', ar: 'الجرد المقارن وتسيير المخزون (CDS 2278)' },
  stocksFormTitle: { fr: 'Enregistrer un mouvement de stock', ar: 'تسجيل حركة مخزون (دخول / خروج)' },
  stocksPhysicalCol: { fr: 'Stock physique', ar: 'المخزون الفعلي' },
  stocksAccountingCol: { fr: 'Stock comptable', ar: 'المخزون المحاسبي' },
  stocksGapCol: { fr: 'Écart', ar: 'الفارق' },
  stocksReconcileBtn: { fr: 'Régulariser', ar: 'تسوية الفارق' },
  stocksTypeIn: { fr: 'Entrée (+) Réapprovisionnement', ar: 'إدخال (+) تموين' },
  stocksTypeOut: { fr: 'Sortie (-) Prélèvement', ar: 'إخراج (-) سحب' },
  stocksMotifLabel: { fr: 'Motif / Bon de mouvement', ar: 'السبب / رقم وصل الحركة' },
  stocksSubmitBtn: { fr: 'Valider le mouvement', ar: 'تسجيل الحركة' },
  stocksHistoryTitle: { fr: 'Historique récent des mouvements', ar: 'سجل حركات المخزون الأخيرة' },
  stocksLowOnly: { fr: 'Afficher uniquement les alertes (< 20)', ar: 'عرض التنبيهات فقط (< 20)' },

  claimsTitle: { fr: 'Réclamations & Assistance Client', ar: 'الشكاوى والمساعدة التقنية والتجارية' },
  claimsNewTitle: { fr: 'Soumettre une réclamation ou demande d’assistance', ar: 'إرسال شكوى أو طلب مساعدة' },
  claimsSubject: { fr: 'Objet de la demande', ar: 'موضوع الشكوى / الطلب' },
  claimsSubjectPh: { fr: 'Ex: Écart sur livraison, duplicata facture...', ar: 'مثال: نقص في الكمية، نسخة فاتورة...' },
  claimsDesc: { fr: 'Description détaillée', ar: 'وصف مفصل' },
  claimsDescPh: { fr: 'Précisez les références produits, quantités ou précisions utiles...', ar: 'اذكر مراجع المنتجات، الكميات أو أي تفاصيل أخرى...' },
  claimsSubmitBtn: { fr: 'Envoyer la réclamation', ar: 'إرسال الشكوى' },
  claimsResponseLabel: { fr: 'Réponse officielle NAFTAL :', ar: 'الرد الرسمي لنفطال:' },
  claimsReplyPh: { fr: 'Rédiger votre réponse au client...', ar: 'اكتب ردك للزبون هنا...' },
  claimsReplyBtn: { fr: 'Envoyer la réponse', ar: 'إرسال الرد' },

  notifTitle: { fr: 'Centre de Notifications', ar: 'مركز الإشعارات والتنبيهات' },
  notifUnreadSub: { fr: '{n} notification(s) non lue(s)', ar: '{n} إشعار(ات) غير مقروءة' },
  notifMarkAll: { fr: 'Tout marquer comme lu', ar: 'تحديد الكل كمقروء' },
  notifMarkOne: { fr: 'Marquer lu', ar: 'تمت القراءة' },
  notifEmpty: { fr: 'Aucune notification pour le moment.', ar: 'لا توجد إشعارات حالياً.' },

  // ExtendedViews (Paiements, Avis, Fournisseurs, Journal)
  payTitle: { fr: 'Historique & Suivi des Paiements', ar: 'سجل ومتابعة المدفوعات' },
  payTotalReceived: { fr: 'Total encaissé', ar: 'إجمالي المبالغ المحصلة' },
  payPendingAmount: { fr: 'En attente d’encaissement', ar: 'في انتظار التحصيل' },
  payConfirmedCount: { fr: 'Paiements confirmés', ar: 'مدفوعات مؤكدة' },
  payValidateBtn: { fr: 'Confirmer le paiement', ar: 'تأكيد التحصيل' },

  reviewsTitle: { fr: 'Avis & Évaluations Clients', ar: 'آراء وتقييمات الزبائن' },
  reviewsPublishTitle: { fr: 'Publier un nouvel avis produit', ar: 'نشر تقييم جديد لمنتج' },

  suppliersTitle: { fr: 'Gestion des Fournisseurs & Approvisionnements', ar: 'إدارة الموردين والتموين' },
  suppliersAddTitle: { fr: 'Ajouter un fournisseur agréé', ar: 'إضافة مورد معتمد جديد' },
  suppliersCodePh: { fr: 'Ex: FRN-ALG-06', ar: 'مثال: FRN-ALG-06' },
  suppliersNamePh: { fr: 'Raison sociale du fournisseur', ar: 'التسمية التجارية للمورد' },
  suppliersWilayaPh: { fr: 'Ex: Mostaganem, Oran...', ar: 'مثال: مستغانم، وهران...' },

  journalTitle: { fr: 'Journal d’Audit & Traçabilité des Opérations', ar: 'سجل العمليات والتدقيق (Audit Log)' },
  journalActorCol: { fr: 'Acteur', ar: 'المستخدم' },
  journalRoleCol: { fr: 'Rôle', ar: 'الدور' },
  journalActionCol: { fr: 'Action', ar: 'العملية' },
  journalTargetCol: { fr: 'Cible', ar: 'الهدف' },
  journalDetailsCol: { fr: 'Détails', ar: 'التفاصيل' },

  // AdminViews (Rapports, Categories, Utilisateurs, Roles, Annexes, Profil, ProduitForm)
  reportsTitle: { fr: 'Rapports des Ventes, Paiements & Stocks', ar: 'تقارير المبيعات والمدفوعات والمخزون' },
  reportsExportOrders: { fr: 'Exporter Ventes (CSV/Excel)', ar: 'تصدير المبيعات (CSV/Excel)' },
  reportsExportTop: { fr: 'Exporter Top Produits (CSV/Excel)', ar: 'تصدير الأكثر طلباً (CSV/Excel)' },
  reportsPrintSummary: { fr: 'Imprimer le rapport PDF', ar: 'طباعة التقرير PDF' },
  reportsTopProductsTitle: { fr: 'Produits les plus commandés', ar: 'المنتجات الأكثر طلباً' },
  reportsMonthlyTitle: { fr: 'Répartition par catégorie', ar: 'توزيع المبيعات حسب الفئة' },
  reportsPaymentMethodsTitle: { fr: 'Répartition par mode de paiement', ar: 'توزيع حسب طريقة الدفع' },

  categoriesTitle: { fr: 'Catégories & Familles de produits', ar: 'فئات وعائلات المنتجات' },
  categoriesAddTitle: { fr: 'Nouvelle catégorie', ar: 'إضافة فئة جديدة' },
  categoriesNamePh: { fr: 'Nom de la catégorie', ar: 'اسم الفئة' },
  categoriesSubsPh: { fr: 'Sous-catégories séparées par des virgules', ar: 'الفئات الفرعية مفصولة بفاصلة' },

  usersTitle: { fr: 'Gestion des Comptes & Permissions', ar: 'إدارة الحسابات والمستخدمين' },
  usersAddTitle: { fr: 'Créer un nouveau compte utilisateur', ar: 'إنشاء حساب مستخدم جديد' },
  usersSearchPh: { fr: 'Filtrer par code, nom, e-mail ou rôle...', ar: 'تصفية حسب الرمز، الاسم، البريد أو الدور...' },
  usersResetPwdBtn: { fr: 'Réinit. MDP', ar: 'تعيين كلمة المرور' },
  usersConfirmToggleTitle: { fr: 'Confirmer le changement de statut', ar: 'تأكيد تغيير حالة الحساب' },
  usersConfirmToggleDesc: {
    fr: 'Voulez-vous {action} le compte « {name} » ({code}) ?',
    ar: 'هل تريد {action} حساب « {name} » ({code})؟',
  },

  rolesTitle: { fr: 'Rôles & Matrice des Permissions', ar: 'الأدوار ومصفوفة الصلاحيات' },
  rolesSubtitle: {
    fr: 'Configurez en direct les droits d’accès applicatifs pour chaque profil opérationnel NAFTAL SERVICE.',
    ar: 'اضبط صلاحيات الوصول والتشغيل لكل دور وظيفي داخل بوابة نفطال سيرفيس.',
  },

  annexesTitle: { fr: 'Annexes Commerciales & Dépôts rattachés', ar: 'الملحقات التجارية والمستودعات التابعة' },
  annexesAddTitle: { fr: 'Ajouter une annexe ou unité commerciale', ar: 'إضافة ملحقة أو وحدة تجارية جديدة' },

  profileTitle: { fr: 'Mon Profil & Sécurité du Compte', ar: 'حسابي الشخصي وأمان الدخول' },
  profileInfoTitle: { fr: 'Informations personnelles & rattachement', ar: 'المعلومات الشخصية والانتماء التجاري' },
  profilePwdTitle: { fr: 'Modifier mon mot de passe', ar: 'تغيير كلمة المرور' },
  profileCurrPwd: { fr: 'Mot de passe actuel', ar: 'كلمة المرور الحالية' },
  profileNewPwd: { fr: 'Nouveau mot de passe', ar: 'كلمة المرور الجديدة' },
  profileConfirmPwd: { fr: 'Confirmer le nouveau mot de passe', ar: 'تأكيد كلمة المرور الجديدة' },
  profileSavePwd: { fr: 'Mettre à jour le mot de passe', ar: 'تحديث كلمة المرور' },

  prodFormTitle: { fr: 'Ajouter un produit au catalogue CDS 2278', ar: 'إضافة منتج جديد إلى كتالوج CDS 2278' },
  prodFormName: { fr: 'Désignation du produit', ar: 'اسم المنتج' },
  prodFormRef: { fr: 'Référence', ar: 'المرجع' },
  prodFormPrice: { fr: 'Prix unitaire (DA)', ar: 'سعر الوحدة (د.ج)' },
  prodFormStock: { fr: 'Stock initial', ar: 'المخزون الأولي' },
  prodFormUnit: { fr: 'Conditionnement / Unité', ar: 'الوحدة / التغليف' },
  prodFormSub: { fr: 'Sous-catégorie', ar: 'الفئة الفرعية' },
  prodFormDesc: { fr: 'Description technique', ar: 'الوصف التقني' },
  prodFormSubmit: { fr: 'Enregistrer le produit', ar: 'حفظ المنتج في الكتالوج' },

  // DocumentsAndNetworkViews (Localites, Depots, Schema)
  locTitle: { fr: 'Réseau des Clients Locaux — 50 Localités (PVA, GL, GD)', ar: 'شبكة الزبائن المحليين — 50 نقطة بيع (PVA، GL، GD)' },
  locSubtitle: {
    fr: 'Annexe Commerciale Mostaganem (CDS 2278) : 33 Points de Vente Agréés (PVA), 7 Gérances Libres (GL) et 10 Gestions Directes (GD).',
    ar: 'الملحقة التجارية مستغانم (CDS 2278): 33 نقطة بيع معتمدة (PVA)، 7 محطات تسيير حر (GL)، و10 محطات تسيير مباشر (GD).',
  },
  locOrderWithBtn: { fr: 'Commander avec ce compte', ar: 'الطلب بهذا الحساب' },

  depTitle: { fr: 'Réseau des 47 Stations S/S GD & Dépôts', ar: 'شبكة 47 محطة خدمات S/S GD والمستودعات' },
  depSubtitle: {
    fr: 'Stations Services Gestion Directe rattachées à la District Commerciale 222 (Secteur 25) — Unités 822 Mostaganem/SBA, 831 Oran, 802 Relizane, 820 Alger.',
    ar: 'محطات الخدمات بالتسيير المباشر التابعة للمقاطعة التجارية 222 (القطاع 25) — وحدات 822 مستغانم/سيدي بلعباس، 831 وهران، 802 غليزان، 820 الجزائر.',
  },

  schemaTitle: { fr: 'Architecture Fonctionnelle & Base MySQL NAFTAL SERVICE', ar: 'الهيكلة الوظيفية وبنية قاعدة البيانات — نفطال سيرفيس' },

  // Validation Messages (used by validation.ts + useSmartForm)
  valRequired: { fr: '{label} est requis.', ar: '{label} مطلوب.' },
  valPhoneChars: {
    fr: 'Caractères non autorisés : utilisez uniquement des chiffres (et + au début).',
    ar: 'أحرف غير مسموح بها: استخدم الأرقام فقط (و + في البداية).',
  },
  valPhonePlusPos: {
    fr: 'Le signe + ne doit apparaître qu’au tout début du numéro.',
    ar: 'تُسمح علامة + في بداية الرقم فقط.',
  },
  valPhoneDz213: {
    fr: 'Numéro +213 incomplet ou invalide (ex. +213 550 88 12 00).',
    ar: 'رقم +213 غير مكتمل أو غير صحيح (مثال: 00 12 88 550 213+).',
  },
  valPhoneIntl: {
    fr: 'Numéro international invalide (8 à 15 chiffres attendus après +).',
    ar: 'رقم دولي غير صحيح (يتطلب من 8 إلى 15 رقماً بعد +).',
  },
  valPhoneMobile10: {
    fr: 'Un numéro mobile algérien doit contenir exactement 10 chiffres (ex. 0550 88 12 00).',
    ar: 'يجب أن يتكون رقم الهاتف النقال الجزائري من 10 أرقام بالضبط (مثال: 00 12 88 0550).',
  },
  valPhoneFixed: {
    fr: 'Un numéro fixe algérien doit contenir 9 ou 10 chiffres (ex. 045 21 44 80).',
    ar: 'يجب أن يتكون رقم الهاتف الثابت الجزائري من 9 أو 10 أرقام (مثال: 80 44 21 045).',
  },
  valPhoneFormat: {
    fr: 'Format algérien attendu : 05/06/07 (10 chiffres), fixe 02/03/04 (9 chiffres) ou +213.',
    ar: 'الصيغة المطلوبة: نقال 05/06/07 (10 أرقام)، ثابت 02/03/04 (9 أرقام) أو 213+.',
  },
  valEmailNoSpaces: {
    fr: 'L’adresse e-mail ne doit contenir aucun espace.',
    ar: 'يجب ألا يحتوي البريد الإلكتروني على أي مسافات.',
  },
  valEmailInvalid: {
    fr: 'Format d’e-mail invalide (ex. utilisateur@domaine.dz).',
    ar: 'صيغة البريد الإلكتروني غير صحيحة (مثال: user@naftal-service.dz).',
  },
  valEmailTooLong: {
    fr: 'Adresse e-mail trop longue (160 caractères max).',
    ar: 'البريد الإلكتروني طويل جداً (الحد الأقصى 160 حرفاً).',
  },
  valPersonMin: {
    fr: '{label} est trop court (minimum {min} caractères).',
    ar: '{label} قصير جداً (الحد الأدنى {min} أحرف).',
  },
  valPersonNoDigits: {
    fr: 'Les chiffres ne sont pas autorisés dans un nom ou prénom.',
    ar: 'لا يُسمح بإدخال الأرقام في الاسم واللقب.',
  },
  valPersonChars: {
    fr: 'Seules les lettres (français, arabe, anglais), espaces, tirets et apostrophes sont autorisés.',
    ar: 'يُسمح فقط بالحروف (العربية والفرنسية والإنجليزية) والمسافات والشرطات.',
  },
  valEntityMin: {
    fr: '{label} doit contenir au moins {min} caractères.',
    ar: 'يجب أن يحتوي {label} على {min} أحرف على الأقل.',
  },
  valEntityValidChars: {
    fr: '{label} doit contenir des lettres ou chiffres valides.',
    ar: 'يجب أن يحتوي {label} على أحرف أو أرقام صحيحة.',
  },
  valCodeRange: {
    fr: '{label} doit contenir entre {min} et {max} caractères.',
    ar: 'يجب أن يتراوح طول {label} بين {min} و {max} خانة.',
  },
  valCodeFormat: {
    fr: '{label} : lettres majuscules, chiffres, tirets (-) ou (_) uniquement.',
    ar: '{label}: حروف لاتينية كبيرة وأرقام والرموز (-) أو (_) فقط.',
  },
  valIdMin: {
    fr: 'Saisissez un code compte (ex. N7619) ou un e-mail valide.',
    ar: 'أدخل رمز الحساب (مثال: N7619) أو بريداً إلكترونياً صحيحاً.',
  },
  valIdEmailInvalid: {
    fr: 'Adresse e-mail invalide (ex. nom@naftal-service.dz).',
    ar: 'البريد الإلكتروني غير صحيح (مثال: nom@naftal-service.dz).',
  },
  valIdCodeInvalid: {
    fr: 'Code compte invalide (lettres, chiffres, - ou _ uniquement).',
    ar: 'رمز الحساب غير صحيح (حروف، أرقام، - أو _ فقط).',
  },
  valPwdLoginMin: {
    fr: 'Saisissez votre mot de passe (4 caractères minimum).',
    ar: 'أدخل كلمة المرور (4 أحرف على الأقل).',
  },
  valPwdMin8: {
    fr: 'Minimum 8 caractères requis pour la sécurité du compte.',
    ar: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.',
  },
  valPwdMax120: {
    fr: 'Mot de passe trop long (120 caractères maximum).',
    ar: 'كلمة المرور طويلة جداً (الحد الأقصى 120 حرفاً).',
  },
  valPwdLetterDigit: {
    fr: 'Doit contenir au moins une lettre et un chiffre.',
    ar: 'يجب أن تحتوي على حرف واحد ورقم واحد على الأقل.',
  },
  valPwdMismatch: {
    fr: 'Les deux mots de passe ne correspondent pas.',
    ar: 'كلمتا المرور غير متطابقتين.',
  },
  valIntRequired: {
    fr: 'Saisissez un nombre entier positif valide.',
    ar: 'أدخل عدداً صحيحاً موجباً.',
  },
  valAmountInvalid: {
    fr: 'Montant invalide : saisissez un nombre positif (ex. 1250.50).',
    ar: 'مبلغ غير صحيح: أدخل رقماً موجباً (مثال: 1250.50).',
  },
  valMinValue: { fr: 'Valeur minimale autorisée : {min}.', ar: 'الحد الأدنى المسموح به: {min}.' },
  valMaxValue: { fr: 'Valeur maximale autorisée : {max}.', ar: 'الحد الأقصى المسموح به: {max}.' },
  valDateFormat: {
    fr: 'Format de date attendu : JJ/MM/AAAA (ex. 25/05/2026).',
    ar: 'صيغة التاريخ المطلوبة: ي ي/ش ش/س س س س (مثال: 25/05/2026).',
  },
  valDateRange: {
    fr: 'L’année doit être comprise entre {minY} et {maxY}.',
    ar: 'يجب أن تكون السنة محصورة بين {minY} و {maxY}.',
  },
  valDateCalendar: {
    fr: 'Date calendaire invalide ({day}/{month}/{year}).',
    ar: 'تاريخ غير موجود في التقويم ({day}/{month}/{year}).',
  },
  valOtp6: {
    fr: 'Le code OTP doit contenir exactement 6 chiffres.',
    ar: 'يجب أن يتكون رمز التحقق OTP من 6 أرقام بالضبط.',
  },
  valPortRange: {
    fr: 'Port MySQL invalide (doit être compris entre 1 et 65535).',
    ar: 'منفذ MySQL غير صحيح (يجب أن يكون بين 1 و 65535).',
  },
  valHostInvalid: {
    fr: 'Hôte invalide (ex. 127.0.0.1 ou localhost).',
    ar: 'اسم المضيف غير صحيح (مثال: 127.0.0.1 أو localhost).',
  },
  valDbNameInvalid: {
    fr: 'Lettres, chiffres et underscores (_) uniquement (2 à 64 caractères).',
    ar: 'حروف لاتينية وأرقام والشرطة السفلية (_) فقط (من 2 إلى 64 خانة).',
  },
  valDbUserInvalid: {
    fr: 'Nom d’utilisateur MySQL invalide.',
    ar: 'اسم مستخدم MySQL غير صحيح.',
  },
  valUrlInvalid: {
    fr: 'URL invalide (doit commencer par http:// ou https://).',
    ar: 'رابط غير صحيح (يجب أن يبدأ بـ http:// أو https://).',
  },
  valTextMin: {
    fr: '{label} doit contenir au moins {min} caractères.',
    ar: 'يجب أن يحتوي {label} على {min} أحرف على الأقل.',
  },
  valTextMax: {
    fr: '{label} ne doit pas dépasser {max} caractères.',
    ar: 'يجب ألا يتجاوز {label} الحد الأقصى ({max} حرفاً).',
  },
  valTextContent: {
    fr: '{label} doit contenir du texte valide.',
    ar: 'يجب أن يحتوي {label} على نص مفهوم وصحيح.',
  },

  // Password Strength Labels
  pwdEmpty: { fr: 'Vide', ar: 'فارغ' },
  pwdWeak: { fr: 'Faible', ar: 'ضعيف' },
  pwdMedium: { fr: 'Moyen', ar: 'متوسط' },
  pwdGood: { fr: 'Bon', ar: 'جيد' },
  pwdStrong: { fr: 'Fort', ar: 'قوي' },

  // StoreContext & Toasts
  toastLoginRequired: {
    fr: 'Veuillez vous connecter pour accéder à votre espace.',
    ar: 'يرجى تسجيل الدخول للوصول إلى هذا الفضاء.',
  },
  toastRoleLimited: {
    fr: 'Accès limité pour le profil {role}.',
    ar: 'صلاحيات وصول محدودة لدور {role}.',
  },
  toastCatalogPermRequired: {
    fr: 'Permission « Gérer le catalogue » requise pour ajouter un produit.',
    ar: 'مطلوب صلاحية « إدارة الكتالوج » لإضافة منتج جديد.',
  },
  toastOutOfStockProduct: {
    fr: 'Rupture de stock pour {nom}.',
    ar: 'نفد المخزون بالنسبة للمنتج {nom}.',
  },
  toastAddedToCart: { fr: 'Produit ajouté au panier.', ar: 'تمت إضافة المنتج إلى السلة.' },
  toastProductUnavailable: { fr: 'Produit indisponible en stock.', ar: 'المنتج غير متوفر حالياً في المخزون.' },
  toastLoginBeforeOrder: {
    fr: 'Veuillez vous connecter avant de valider une commande.',
    ar: 'يرجى تسجيل الدخول قبل تأكيد الطلبية.',
  },
  toastStockInsufficientCart: {
    fr: 'Stock insuffisant pour {nom}.',
    ar: 'المخزون غير كافٍ للمنتج {nom}.',
  },
  toastInvalidAddr: { fr: 'Adresse de livraison invalide.', ar: 'عنوان التسليم غير صالح.' },
  toastInvalidOtpEmail: { fr: 'E-mail OTP invalide.', ar: 'البريد الإلكتروني لرمز OTP غير صالح.' },
  toastOrderSubmittedOtp: {
    fr: 'Commande {id} confirmée par OTP.',
    ar: 'تم إرسال وتأكيد الطلبية {id} عبر رمز OTP.',
  },
  toastOrderStatusUpdated: {
    fr: 'Statut de commande mis à jour.',
    ar: 'تم تحديث حالة الطلبية بنجاح.',
  },
  toastPaymentRecorded: {
    fr: 'Paiement enregistré pour {id}.',
    ar: 'تم تسجيل الدفع للطلبية {id}.',
  },
  toastDriverAssigned: {
    fr: 'Livreur {name} affecté.',
    ar: 'تم تعيين الموزع {name} بنجاح.',
  },
  toastDeliveryScheduled: {
    fr: 'Date et créneau de livraison planifiés.',
    ar: 'تمت جدولة تاريخ وفترة التوصيل.',
  },
  toastDeliveryCompleted: {
    fr: 'Livraison marquée comme livrée.',
    ar: 'تم تأكيد إتمام التسليم بنجاح.',
  },
  toastDeliveryFailed: {
    fr: 'Échec de livraison signalé avec motif.',
    ar: 'تم تسجيل تعذر التسليم مع السبب.',
  },
  toastStockInsufficientMove: {
    fr: 'Stock insuffisant ({stock} disponibles pour {nom}).',
    ar: 'المخزون غير كافٍ ({stock} متوفر فقط للمنتج {nom}).',
  },
  toastStockMoveSaved: {
    fr: 'Mouvement enregistré ({nom}).',
    ar: 'تم تسجيل حركة المخزون ({nom}).',
  },
  toastGapReconciled: {
    fr: 'Écart régularisé pour {nom}.',
    ar: 'تمت تسوية فارق الجرد للمنتج {nom}.',
  },
  toastClaimCreated: { fr: 'Réclamation enregistrée.', ar: 'تم تسجيل الشكوى وإرسالها بنجاح.' },
  toastClaimReplied: { fr: 'Réponse enregistrée.', ar: 'تم حفظ وإرسال الرد بنجاح.' },
  toastReviewPublished: { fr: 'Merci ! Votre avis a été publié.', ar: 'شكراً لك! تم نشر تقييمك بنجاح.' },
  toastSupplierAdded: { fr: 'Fournisseur {nom} ajouté.', ar: 'تمت إضافة المورد {nom}.' },
  toastSupplierToggled: { fr: 'Statut fournisseur mis à jour.', ar: 'تم تحديث حالة المورد.' },
  toastNotifAllRead: { fr: 'Notifications marquées comme lues.', ar: 'تم تحديد جميع الإشعارات كمقروءة.' },
  toastRefExists: {
    fr: 'La référence "{ref}" existe déjà dans le catalogue.',
    ar: 'المرجع "{ref}" موجود مسبقاً في الكتالوج.',
  },
  toastProductAdded: { fr: 'Produit ajouté au catalogue.', ar: 'تمت إضافة المنتج إلى الكتالوج.' },
  toastProductUpdated: { fr: 'Fiche produit mise à jour.', ar: 'تم تحديث بطاقة المنتج.' },
  toastProductDeleted: { fr: 'Produit supprimé du catalogue.', ar: 'تم حذف المنتج من الكتالوج.' },
  toastStaffCannotShop: {
    fr: "L'espace de gestion est réservé à l'administration du catalogue (ajout, modification, suppression), pas à l'achat.",
    ar: 'فضاء الإدارة مخصص لتسيير الكتالوج (إضافة، تعديل، حذف) وليس للشراء.',
  },
  toastCategoryAdded: { fr: 'Catégorie "{nom}" ajoutée.', ar: 'تمت إضافة الفئة "{nom}".' },
  toastUserCreated: { fr: 'Utilisateur {name} créé.', ar: 'تم إنشاء حساب المستخدم {name}.' },
  toastLastAdminDisable: {
    fr: 'Impossible de désactiver le dernier compte Administrateur actif.',
    ar: 'لا يمكن تعطيل آخر حساب مدير نشط في النظام.',
  },
  toastUserStatusUpdated: { fr: 'Statut utilisateur mis à jour.', ar: 'تم تحديث حالة المستخدم.' },
  toastLastAdminRole: {
    fr: 'Au moins un compte Administrateur doit rester actif.',
    ar: 'يجب بقاء حساب مدير واحد نشط على الأقل.',
  },
  toastRoleUpdated: { fr: 'Rôle mis à jour.', ar: 'تم تحديث الدور بنجاح.' },
  toastPwdResetAdmin: { fr: 'Mot de passe réinitialisé.', ar: 'تمت إعادة تعيين كلمة المرور.' },
  toastForgotPwdSaved: {
    fr: 'Nouveau mot de passe enregistré pour {code}.',
    ar: 'تم حفظ كلمة المرور الجديدة للحساب {code}.',
  },
  toastAnnexeSaved: { fr: 'Annexe "{nom}" enregistrée.', ar: 'تم حفظ الملحقة "{nom}".' },
  toastProfileSaved: { fr: 'Profil mis à jour.', ar: 'تم تحديث معلومات الحساب.' },
  toastPwdChanged: { fr: 'Mot de passe modifié avec succès.', ar: 'تم تغيير كلمة المرور بنجاح.' },
  toastConnected: { fr: 'Connecté : {name} ({profil}).', ar: 'تم تسجيل الدخول: {name} ({profil}).' },
  toastDisconnected: { fr: 'Session déconnectée.', ar: 'تم تسجيل الخروج من الجلسة.' },
  toastAccountActive: { fr: 'Compte actif : {name} ({code})', ar: 'الحساب النشط: {name} ({code})' },
  toastRegistered: {
    fr: 'Compte {code} ({profil}) créé et connecté.',
    ar: 'تم إنشاء الحساب {code} ({profil}) وتسجيل الدخول بنجاح.',
  },
  toastSqlExported: {
    fr: 'Fichier SQL XAMPP (naftal_service_xampp.sql) téléchargé.',
    ar: 'تم تنزيل ملف SQL الخاص بـ XAMPP (naftal_service_xampp.sql).',
  },
  toastDbSynced: {
    fr: 'Données synchronisées depuis MySQL XAMPP.',
    ar: 'تمت مزامنة البيانات من قاعدة MySQL XAMPP.',
  },
  toastDemoReset: {
    fr: 'Données de démonstration réinitialisées.',
    ar: 'تمت إعادة ضبط البيانات التجريبية.',
  },
  errSupplierDuplicate: {
    fr: 'Le code fournisseur {code} existe déjà.',
    ar: 'رمز المورد {code} موجود مسبقاً.',
  },
  errDuplicateCodeOrEmailDetail: {
    fr: 'Un compte existe déjà avec ce code ({code}) ou cet e-mail.',
    ar: 'يوجد حساب مسجل مسبقاً بهذا الرمز ({code}) أو هذا البريد الإلكتروني.',
  },
  errDuplicateCodeOrEmail: {
    fr: 'Un compte existe déjà avec ce code ou cette adresse e-mail.',
    ar: 'يوجد حساب مسجل مسبقاً بهذا الرمز أو البريد الإلكتروني.',
  },
  errEnterCodeOrEmail: {
    fr: 'Saisissez votre code compte ou e-mail.',
    ar: 'أدخل رمز الحساب أو البريد الإلكتروني.',
  },
  errAccountNotFoundShort: {
    fr: 'Aucun compte trouvé pour « {id} ».',
    ar: 'لم يتم العثور على أي حساب لـ « {id} ».',
  },
  errAccountNotFoundLogin: {
    fr: 'Aucun compte trouvé pour « {id} ». Vérifiez le code client ou l’e-mail.',
    ar: 'لم يتم العثور على أي حساب لـ « {id} ». تحقق من رمز الزبون أو البريد الإلكتروني.',
  },
  errAccountSuspended: {
    fr: 'Ce compte est suspendu. Contactez votre administrateur.',
    ar: 'هذا الحساب معلق. يرجى التواصل مع الإدارة.',
  },
  errAccountDisabled: {
    fr: 'Ce compte est désactivé. Contactez l’administrateur.',
    ar: 'هذا الحساب معطل. يرجى التواصل مع الإدارة.',
  },
  errAccountMissing: {
    fr: 'Compte introuvable.',
    ar: 'الحساب غير موجود.',
  },
  errActiveAccountMissing: {
    fr: 'Compte actif introuvable.',
    ar: 'الحساب النشط غير موجود.',
  },
  errCurrentPwdWrong: {
    fr: 'Le mot de passe actuel est incorrect.',
    ar: 'كلمة المرور الحالية غير صحيحة.',
  },
  errWrongPassword: {
    fr: 'Mot de passe incorrect pour ce compte.',
    ar: 'كلمة المرور غير صحيحة لهذا الحساب.',
  },
  errAccountDisabledCode: {
    fr: 'Le compte {code} est désactivé.',
    ar: 'الحساب {code} معطل حالياً.',
  },
  notifLowStockTitle: {
    fr: 'Seuil bas atteint — {nom}',
    ar: 'تنبيه نقص المخزون — {nom}',
  },
  notifLowStockMsg: {
    fr: 'Le stock disponible est passé sous le seuil ({stock} unités).',
    ar: 'انخفضت الكمية المتوفرة تحت الحد الأدنى ({stock} وحدة).',
  },
  notifNewOrderTitle: {
    fr: 'Nouvelle commande {id} (OTP confirmé)',
    ar: 'طلبية جديدة {id} (مؤكدة برمز OTP)',
  },
  notifNewOrderMsg: {
    fr: '{client} a soumis une commande de {total} à valider.',
    ar: 'أرسل {client} طلبية بمبلغ {total} بانتظار المصادقة.',
  },
  notifOrderStatusTitle: {
    fr: 'Commande {id} — {status}',
    ar: 'الطلبية {id} — {status}',
  },
  notifOrderStatusMsg: {
    fr: 'Pour {client} : le statut de votre commande {id} est maintenant « {status} ».',
    ar: 'إشعار إلى {client}: أصبحت حالة طلبيتك {id} الآن « {status} ».',
  },
  notifDriverAssignedTitle: {
    fr: 'Livreur affecté — {cmd}',
    ar: 'تم تعيين الموزع — {cmd}',
  },
  notifDriverAssignedMsg: {
    fr: '{driver} a été affecté à la livraison chez {client}.',
    ar: 'تم تعيين الموزع {driver} لتوصيل الطلبية إلى {client}.',
  },
  notifDeliveryPlannedTitle: {
    fr: 'Créneau planifié — {cmd}',
    ar: 'موعد التسليم المجدول — {cmd}',
  },
  notifDeliveryPlannedMsg: {
    fr: 'Livraison prévue le {date} ({slot}) pour {client}.',
    ar: 'موعد التوصيل المقرر يوم {date} ({slot}) لفائدة {client}.',
  },
  notifDeliveryDoneTitle: {
    fr: 'Livraison confirmée — {cmd}',
    ar: 'تم تأكيد التسليم — {cmd}',
  },
  notifDeliveryDoneMsg: {
    fr: '{driver} a clôturé la livraison chez {client}.',
    ar: 'أنهى {driver} توصيل الطلبية إلى {client}.',
  },
  notifClaimNewTitle: {
    fr: 'Nouvelle réclamation — {cmd}',
    ar: 'شكوى جديدة — {cmd}',
  },
  notifClaimReplyTitle: {
    fr: 'Réponse à votre réclamation ({cmd})',
    ar: 'رد على شكواك ({cmd})',
  },
  statusAccepteeInvoice: {
    fr: 'Acceptée (Facture disponible)',
    ar: 'مؤكدة (الفاتورة جاهزة)',
  },
  statusPreteDispatch: {
    fr: 'Prête pour expédition',
    ar: 'جاهزة للشحن والتسليم',
  },
  statusRefusedWithReason: {
    fr: 'Refusée{reason}',
    ar: 'مرفوضة{reason}',
  },
  defaultDriverWord: { fr: 'Le livreur', ar: 'الموزع' },
} as const satisfies Record<string, TranslationPair>;

export type TranslationKey = keyof typeof TRANSLATIONS;

export function translate(
  lang: Lang,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const entry = TRANSLATIONS[key];
  let out: string = entry ? entry[lang] : String(key);
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
}
