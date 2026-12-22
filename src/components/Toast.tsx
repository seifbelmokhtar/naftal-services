import React from 'react';
import { ToastTone, useStore } from '../context/StoreContext';

const TONE_CONFIG: Record<
  ToastTone,
  { icon: string; containerClass: string; iconClass: string }
> = {
  success: {
    icon: 'check_circle',
    containerClass: 'bg-brand-navy text-light-on-primary border-brand-gold',
    iconClass: 'text-brand-gold',
  },
  error: {
    icon: 'error',
    containerClass: 'bg-light-error text-light-on-error border-light-error-container',
    iconClass: 'text-light-error-container',
  },
  warning: {
    icon: 'warning',
    containerClass: 'bg-light-secondary-container text-light-on-secondary-container border-brand-navy',
    iconClass: 'text-brand-navy',
  },
  info: {
    icon: 'info',
    containerClass: 'bg-light-primary text-light-on-primary border-light-inverse-primary',
    iconClass: 'text-light-inverse-primary',
  },
};

export const Toast: React.FC = () => {
  const { toastMessage, toastTone } = useStore();
  if (!toastMessage) return null;

  const cfg = TONE_CONFIG[toastTone] ?? TONE_CONFIG.success;

  return (
    <div
      role={toastTone === 'error' ? 'alert' : 'status'}
      aria-live={toastTone === 'error' ? 'assertive' : 'polite'}
      className={`no-print fixed bottom-4 end-4 sm:bottom-6 sm:end-6 z-50 max-w-[calc(100vw-2rem)] sm:max-w-md flex items-center gap-2.5 px-4 py-3 rounded-lg border shadow-lg ${cfg.containerClass}`}
    >
      <span
        className={`material-symbols-outlined text-[20px] shrink-0 ${cfg.iconClass}`}
        aria-hidden="true"
      >
        {cfg.icon}
      </span>
      <span className="font-label text-[13px] font-semibold leading-snug">{toastMessage}</span>
    </div>
  );
};
