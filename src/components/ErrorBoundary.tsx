import { Component, type ReactNode } from 'react';
import PromptWorksSignature from './PromptWorksSignature';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('[PromptWorks Studio] Unexpected render error:', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full bg-daylight backdrop-paper-keylight text-ink font-sans flex items-center justify-center px-6">
          <div className="max-w-md w-full text-center space-y-4">
            <div className="flex justify-center text-ink">
              <PromptWorksSignature className="h-[28px] w-auto" />
            </div>
            <h1 className="display-hero-mona text-[23px] leading-[1.25] tracking-[-0.025em]">
              Something interrupted the showcase.
            </h1>
            <p className="text-[14px] font-light leading-[1.6] text-ink/75">
              Reload the page to restore the PromptWorks Studio interactive
              archive.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-2 px-5 py-2 rounded-full bg-ink hover:bg-ink/85 text-daylight font-sans text-[11.5px] font-light tracking-[0.02em] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/45 focus-visible:ring-offset-2 focus-visible:ring-offset-daylight"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
