import React from 'react';
import { getStoredLang } from '../i18n/domain';
import { translate } from '../i18n/translations';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('NAFTAL SERVICE UI error boundary:', error, info.componentStack);
  }

  private handleReset = () => {
    window.location.hash = '#accueil';
    window.location.reload();
  };

  override render() {
    if (this.state.hasError) {
      const lang = getStoredLang();
      return (
        <div
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          className="min-h-screen bg-light-surface text-light-on-surface flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4 shadow-sm">
            <div className="flex items-center gap-3 text-brand-navy">
              <span className="material-symbols-outlined text-[28px] text-light-error" aria-hidden="true">
                error
              </span>
              <h1 className="font-headline text-[20px] font-bold">
                {translate(lang, 'errorTitle')}
              </h1>
            </div>
            <p className="font-body text-[14px] text-light-on-surface-variant leading-relaxed">
              {translate(lang, 'errorDesc')}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-4 py-2 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary cursor-pointer"
              >
                {translate(lang, 'errorReload')}
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="px-4 py-2 rounded border border-light-outline-variant text-brand-navy font-label text-[13px] font-semibold hover:bg-light-surface-container-low cursor-pointer"
              >
                {translate(lang, 'errorRetry')}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
