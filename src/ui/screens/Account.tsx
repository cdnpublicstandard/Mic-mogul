import { useState, type FormEvent } from 'react'
import { useAccount } from '../../store/account'
import { useGame } from '../../store/game'
import { Button, Card, Field, cx, inputCls } from '../components/kit'

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

/** Shown instead of the game when accounts are on and nobody is signed in. */
export function SignInScreen() {
  const acc = useAccount()
  const [mode, setMode] = useState<'signIn' | 'signUp' | 'reset'>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setMsg(null)
    const r = mode === 'signIn' ? await acc.signIn(email, password) : mode === 'signUp' ? await acc.signUp(email, password) : await acc.resetPassword(email)
    setBusy(false)
    if (!r.ok) setMsg({ text: r.message, bad: true })
    else if (r.message) setMsg({ text: r.message, bad: false })
  }
  const google = async () => { setBusy(true); const r = await acc.signInWithGoogle(); setBusy(false); if (!r.ok) setMsg({ text: r.message, bad: true }) }

  if (acc.status === 'loading') return <div className="flex min-h-full items-center justify-center p-4 text-muted" role="status">Checking your account…</div>
  const title = mode === 'signIn' ? 'Sign in' : mode === 'signUp' ? 'Create your account' : 'Reset your password'
  return (
    <main id="main" className="flex min-h-full items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mb-2 text-5xl" aria-hidden>🎙️</div>
          <p className="text-3xl font-black tracking-tight">MIC MOGUL</p>
          <p className="text-sm text-muted">An account keeps your careers, saves and achievements on every device.</p>
        </div>
        <Card>
          <h1 className="mb-3 text-xl font-bold">{title}</h1>
          {mode !== 'reset' && (
            <>
              <Button className="flex w-full items-center justify-center gap-2" onClick={google} disabled={busy}><GoogleMark /> Continue with Google</Button>
              <div className="my-3 flex items-center gap-2 text-xs text-muted" aria-hidden><span className="h-px flex-1 bg-line" />or with email<span className="h-px flex-1 bg-line" /></div>
            </>
          )}
          <form onSubmit={submit} className="space-y-3">
            <Field label="Email"><input className={cx(inputCls, 'w-full')} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            {mode !== 'reset' && (
              <Field label="Password" hint={mode === 'signUp' ? 'At least 8 characters.' : undefined}>
                <input className={cx(inputCls, 'w-full')} type="password" autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
            )}
            <Button type="submit" variant="primary" className="w-full" disabled={busy}>{mode === 'signIn' ? 'Sign in' : mode === 'signUp' ? 'Create account' : 'Send reset link'}</Button>
          </form>
          {msg && <p role={msg.bad ? 'alert' : 'status'} className={cx('mt-3 text-sm', msg.bad ? 'text-bad' : 'text-good')}>{msg.text}</p>}
          <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
            {mode === 'signIn' ? <button type="button" className="text-accent underline" onClick={() => { setMode('signUp'); setMsg(null) }}>Create an account</button>
              : <button type="button" className="text-accent underline" onClick={() => { setMode('signIn'); setMsg(null) }}>I already have an account</button>}
            {mode === 'signIn' && <button type="button" className="text-muted underline" onClick={() => { setMode('reset'); setMsg(null) }}>Forgot password?</button>}
          </div>
        </Card>
        {acc.mode === 'test' && <p className="mt-3 text-center text-xs text-warn">Test accounts: stored only in this browser, for development.</p>}
        <p className="mt-6 text-center text-xs text-muted">We store your email, your saved careers and your achievements, nothing else. You can delete your account and everything in it at any time.</p>
      </div>
    </main>
  )
}

/** One-time offer to copy this device's saves into the account. */
export function ImportLocalPrompt() {
  const acc = useAccount()
  const [done, setDone] = useState<string | null>(null)
  if (acc.status !== 'signedIn' || (acc.localToImport === 0 && !done)) return null
  return (
    <Card className="mb-4 text-left" title="Saves on this device">
      {done ? <p role="status" className="text-sm text-good">{done}</p> : (
        <>
          <p className="text-sm">This device has {acc.localToImport} saved game{acc.localToImport > 1 ? 's' : ''} from before you signed in. Add {acc.localToImport > 1 ? 'them' : 'it'} to your account so you can continue anywhere?</p>
          <div className="mt-3 flex gap-2">
            <Button variant="primary" disabled={acc.busy} onClick={async () => { const n = await acc.uploadLocal(); setDone(n >= 0 ? `Added ${n} save${n === 1 ? '' : 's'} to your account.` : `Upload failed: ${useAccount.getState().syncError ?? 'unknown error'}`) }}>Add to my account</Button>
            <Button onClick={() => acc.skipLocal()}>Not now</Button>
          </div>
        </>
      )}
    </Card>
  )
}

/** Signed-in banner on the main menu. */
export function AccountBar() {
  const acc = useAccount()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  if (acc.status !== 'signedIn' || !acc.user) return null
  return (
    <div className="mb-6 rounded-xl border border-line bg-panel p-3 text-left text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-semibold">Signed in as {acc.user.name ?? acc.user.email}</div>
          <div className="text-xs text-muted">{acc.user.provider === 'google' ? 'Google account' : acc.user.email} · {acc.cloudSaves.length} cloud save{acc.cloudSaves.length === 1 ? '' : 's'} · {acc.achievementIds.length} achievement{acc.achievementIds.length === 1 ? '' : 's'}</div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => acc.signOut()}>Sign out</Button>
          {acc.mode !== 'off' && <Button size="sm" variant="danger" onClick={() => setConfirmDelete(true)}>Delete account</Button>}
        </div>
      </div>
      {acc.syncError && <p role="alert" className="mt-2 text-xs text-bad">Cloud sync problem: {acc.syncError}. Your game is still saved on this device.</p>}
      {confirmDelete && (
        <div className="mt-3 rounded-lg border border-bad/60 p-3">
          <p>Delete your account, cloud saves and achievements for good? Saves on this device stay.</p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" variant="danger" onClick={async () => { const r = await acc.deleteAccount(); if (!r.ok) setErr(r.message) }}>Yes, delete everything</Button>
            <Button size="sm" onClick={() => setConfirmDelete(false)}>Keep my account</Button>
          </div>
          {err && <p role="alert" className="mt-2 text-xs text-bad">{err}</p>}
        </div>
      )}
    </div>
  )
}

/** Cloud saves list for the Load screen. */
export function CloudSaves() {
  const acc = useAccount()
  const toast = useGame((s) => s.toast)
  const [err, setErr] = useState<string | null>(null)
  if (acc.status !== 'signedIn') return null
  return (
    <section aria-label="Cloud saves" className="mb-6">
      <h2 className="mb-2 text-lg font-semibold">In your account</h2>
      {acc.cloudSaves.length === 0 && <Card><p className="text-sm text-muted">No cloud saves yet. Your career is copied here as you play.</p></Card>}
      <div className="space-y-2">
        {acc.cloudSaves.map((s) => (
          <Card key={s.slot}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-semibold">{s.podcastName} <span className="text-muted">· {s.label}</span></div>
                <div className="text-xs text-muted">Week {s.week + 1} · {new Date(s.updatedAt).toLocaleString()} · {s.status}</div>
              </div>
              <div className="flex gap-2">
                <Button variant="primary" disabled={acc.busy} onClick={async () => { const e = await acc.openCloud(s.slot); if (e) setErr(e); else toast(`Loaded “${s.podcastName}” from your account.`, 'good') }}>Load</Button>
                <Button variant="danger" disabled={acc.busy} onClick={() => acc.deleteCloud(s.slot)} aria-label={`Delete cloud save ${s.podcastName} ${s.label}`}>Delete</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
      {err && <p role="alert" className="mt-3 text-sm text-bad">{err}</p>}
      <h2 className="mb-2 mt-6 text-lg font-semibold">On this device</h2>
    </section>
  )
}
