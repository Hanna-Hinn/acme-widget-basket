import { Component, type ErrorInfo, type ReactNode } from 'react'
import { logger } from '../lib/logger'

/** Shows a way out instead of a blank page if rendering ever crashes, and logs what happened. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false }

  static getDerivedStateFromError() {
    return { crashed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logger.error('ui.crashed', { message: error.message, stack: info.componentStack })
  }

  render() {
    if (!this.state.crashed) return this.props.children

    return (
      <main className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <p className="text-xl font-semibold">Something went wrong on this page.</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-4 rounded-xl bg-ink px-4 py-3 font-semibold text-white">
            Reload the page
          </button>
        </div>
      </main>
    )
  }
}
