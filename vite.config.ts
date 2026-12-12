import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

/** Adds a strict Content-Security-Policy to production builds only (dev needs inline HMR scripts). */
function csp(): Plugin {
  const policy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"
  return {
    name: 'mic-mogul-csp',
    apply: 'build',
    transformIndexHtml: (html) => html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`),
  }
}

export default defineConfig({
  // relative asset paths so the built game also runs from a sub-folder or a file host
  base: './',
  plugins: [react(), tailwindcss(), csp()],
  build: {
    rolldownOptions: {
      output: {
        // Separate long-lived vendor code from game code so updates re-download less.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|zustand)[\\/]/ },
            { name: 'charts', test: /node_modules[\\/](recharts|d3-[a-z-]+|victory-vendor|internmap|decimal\.js-light|es-toolkit|eventemitter3|immer|reselect|@reduxjs|react-redux|redux|use-sync-external-store|clsx|tiny-invariant)[\\/]/ },
          ],
        },
      },
    },
  },
})
