import { Component, type ReactNode } from "react";

interface State {
  hasError: boolean;
}

// Last-resort catch: a failed chunk or render bug should show the
// brand, not a white screen.
export default class ErrorBoundary extends Component<
  { children: ReactNode },
  State
> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-coal px-6 text-center">
          <p className="eyebrow">Maison Élégance</p>
          <h1 className="font-serif text-4xl text-ivory">Something interrupted the evening.</h1>
          <p className="max-w-md text-warmgray">
            A part of the page could not be loaded. Please refresh — if it
            happens again, call us and we will gladly help by phone.
          </p>
          <button className="btn-gold" onClick={() => window.location.reload()}>
            Reload the page
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}
