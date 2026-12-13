import { useEffect } from 'react'
import { useGame } from './store/game'
import { MainMenu, LoadMenu, NewCareer } from './ui/screens/Menus'
import { Shell } from './ui/Shell'
import { cx } from './ui/components/kit'
import { useAccount } from './store/account'
import { SignInScreen } from './ui/screens/Account'
import { QuickRunScreen } from './ui/screens/QuickRun'
import { challengeFromLocation, useQuickRun } from './store/quickRun'

export default function App() {
  const { game, menu, toasts, dismiss, theme } = useGame()
  useEffect(() => { document.documentElement.classList.toggle('light', theme === 'light') }, [theme])
  const account = useAccount((a) => a.status)
  useEffect(() => { void useAccount.getState().init() }, [])
  // a shared challenge link (#qr=...) opens Quick Run with that challenge ready to play
  useEffect(() => {
    const c = challengeFromLocation()
    if (!c) return
    useQuickRun.getState().setInvite(c)
    if (!useQuickRun.getState().run) useGame.getState().setMenu('quick')
    try { history.replaceState(null, '', location.pathname + location.search) } catch { /* not critical */ }
  }, [])
  const needSignIn = account === 'loading' || account === 'signedOut'
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-accent focus:px-3 focus:py-1 focus:text-black">Skip to content</a>
      {needSignIn ? <SignInScreen /> : menu === 'quick' ? <QuickRunScreen /> : menu === 'new' ? <NewCareer /> : menu === 'load' ? <LoadMenu /> : game ? <Shell /> : <MainMenu />}
      <div className="pointer-events-none fixed bottom-3 right-3 z-[60] flex max-w-sm flex-col gap-2" aria-live="polite" role="status">
        {toasts.map((t) => (
          <button key={t.id} onClick={() => dismiss(t.id)} className={cx('pointer-events-auto rounded-lg border bg-panel px-3 py-2 text-left text-sm shadow-lg', t.kind === 'good' && 'border-good/60', t.kind === 'bad' && 'border-bad/60 text-bad', t.kind === 'info' && 'border-line')}>{t.text}</button>
        ))}
      </div>
    </>
  )
}
