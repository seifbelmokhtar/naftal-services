import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { TranslationKey } from '../i18n/translations';

const STATUS_MAP: Record<string, { labelKey: TranslationKey; icon: string; className: string }> = {
  en_attente: {
    labelKey: 'stEnAttente',
    icon: 'schedule',
    className:
      'bg-light-secondary-container/80 text-light-on-secondary-container border border-light-secondary/30',
  },
  acceptee: {
    labelKey: 'stAcceptee',
    icon: 'check_circle',
    className: 'bg-light-surface-container text-brand-navy border border-brand-navy/30',
  },
  en_preparation: {
    labelKey: 'stEnPreparation',
    icon: 'inventory',
    className: 'bg-light-surface-container text-brand-navy border border-brand-navy/30',
  },
  prete: {
    labelKey: 'stPrete',
    icon: 'package_2',
    className: 'bg-light-surface-container text-brand-navy border border-brand-navy/30',
  },
  en_livraison: {
    labelKey: 'stEnLivraison',
    icon: 'local_shipping',
    className: 'bg-brand-navy text-light-on-primary border border-brand-navy',
  },
  livree: {
    labelKey: 'stLivree',
    icon: 'task_alt',
    className: 'bg-success text-light-on-primary border border-success',
  },
  refusee: {
    labelKey: 'stRefusee',
    icon: 'cancel',
    className: 'bg-light-error-container text-light-on-error-container border border-light-error/30',
  },
  payee: {
    labelKey: 'stPayee',
    icon: 'payments',
    className: 'bg-success text-light-on-primary border border-success',
  },
  a_affecter: {
    labelKey: 'stAAffecter',
    icon: 'pending_actions',
    className:
      'bg-light-secondary-container/80 text-light-on-secondary-container border border-light-secondary/30',
  },
  en_cours: {
    labelKey: 'stEnCours',
    icon: 'sync',
    className:
      'bg-light-secondary-container/80 text-light-on-secondary-container border border-light-secondary/30',
  },
  traitee: {
    labelKey: 'stTraitee',
    icon: 'task_alt',
    className: 'bg-success text-light-on-primary border border-success',
  },
  echec: {
    labelKey: 'stEchec',
    icon: 'report_problem',
    className: 'bg-light-error-container text-light-on-error-container border border-light-error/30',
  },
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const { t } = useLanguage();
  const entry = STATUS_MAP[status];

  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap px-2 py-1 rounded font-label text-[11px] font-semibold leading-none ${
        entry
          ? entry.className
          : 'bg-light-surface-container text-light-on-surface border border-light-outline-variant'
      }`}
    >
      <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
        {entry ? entry.icon : 'info'}
      </span>
      <span>{entry ? t(entry.labelKey) : status}</span>
    </span>
  );
};
