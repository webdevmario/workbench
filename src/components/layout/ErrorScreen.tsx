import { Component } from "react";
import type { ReactNode } from "react";

/** Shown instead of a blank page when a screen breaks. */
export class ErrorScreen extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  override render() {
    if (!this.state.broken) {
      return this.props.children;
    }

    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-xl font-semibold">That page didn&apos;t open</h1>
        <p className="text-wb-text-muted" role="alert">
          Something went wrong in Workbench. Your saved data is still in this browser.
        </p>
        <button
          className="rounded-lg bg-wb-accent px-5 py-2.5 text-[0.875rem] font-medium text-wb-bg transition-all hover:brightness-110"
          onClick={() => window.location.reload()}
          type="button"
        >
          Open it again
        </button>
      </main>
    );
  }
}
