import React from 'react';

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

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Application Error:', error, errorInfo);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center px-6 py-12 bg-[#07131e] text-[#f6efe7]">
          <div className="max-w-md w-full rounded-2xl border border-[#1d8db1]/35 bg-[#0c2135] p-8 text-center">
            <h1 className="font-editorial font-bold text-4xl hero-brand-gradient mb-3">
              Joyeux Noël
            </h1>
            <p className="text-sm text-[#f6efe7]/80 mb-6 leading-relaxed">
              Une erreur inattendue est survenue lors de l'affichage du sapin. Rechargez la page pour retrouver les vœux.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-lg bg-[#b82c4b] text-white font-semibold text-sm hover:brightness-110 transition cursor-pointer"
            >
              Recharger la page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
