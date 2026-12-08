import { Component, type ReactNode } from 'react';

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
    console.error('[Promptworks Studio] Unexpected render error:', error);
  }

  private handleReload = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full bg-daylight text-ink font-sans flex items-center justify-center px-6">
          <div className="max-w-md w-full text-center space-y-4">
            <p className="font-serif text-[23px] italic font-medium leading-none tracking-[0.02em] text-ink">
              PW
            </p>
            <h1 className="text-[20px] font-normal tracking-tight">
              Something interrupted the showcase.
            </h1>
            <p className="text-[13px] leading-[1.6] text-ink/70">
              Reload the page to restore the Promptworks Studio interactive
              archive.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-2 px-5 py-2 rounded-full bg-ink hover:bg-ink/85 text-daylight text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap"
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
