import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  componentDidCatch(error: Error) { console.error('UI error', error) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mx-auto max-w-lg p-8 text-center">
        <h1 className="mb-2 text-xl font-bold">Something went wrong</h1>
        <p className="mb-4 text-sm text-muted">The game hit an unexpected error. Your last autosave is safe.</p>
        <pre className="mb-4 overflow-auto rounded bg-panel p-2 text-left text-xs">{this.state.error.message}</pre>
        <button className="rounded-lg bg-accent px-4 py-2 font-medium text-on-accent" onClick={() => location.reload()}>Reload</button>
      </div>
    )
  }
}
