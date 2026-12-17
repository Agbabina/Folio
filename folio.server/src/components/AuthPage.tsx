import { useState, type FormEvent } from 'react';
import { ArrowRight, BookOpen, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import './AuthPage.css';

type Mode = 'login' | 'register';

export function AuthPage() {
  const { login, register, error } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      if (mode === 'register') await register(displayName.trim(), email.trim(), password);
      else await login(email.trim(), password);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : error ?? 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-story">
        <a className="auth-brand" href="/" aria-label="Folio home"><span className="auth-brand-mark">f.</span><span>folio</span></a>
        <div className="auth-story-copy">
          <span className="auth-eyebrow">A HOME FOR YOUR THINKING</span>
          <h1>Your ideas deserve<br /><em>room to grow.</em></h1>
          <p>Notes, research, mathematics and projects — thoughtfully organised, and ready whenever you are.</p>
          <div className="auth-feature-list">
            <span><i /> Your workspace, across devices</span>
            <span><i /> Offline-first by design</span>
            <span><i /> Built for deep work</span>
          </div>
        </div>
        <div className="auth-story-footer"><span>Folio</span><span>Think clearly. Keep everything.</span></div>
        <div className="auth-orbit auth-orbit-one" /><div className="auth-orbit auth-orbit-two" />
      </section>

      <section className="auth-panel">
        <div className="auth-panel-inner">
          <div className="auth-mobile-brand"><span className="auth-brand-mark">f.</span><span>folio</span></div>
          <div className="auth-form-heading">
            <span className="auth-eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</span>
            <h2>{mode === 'login' ? 'Sign in to Folio' : 'Create your account'}</h2>
            <p>{mode === 'login' ? 'Pick up right where your thinking left off.' : 'Make a little space for your next big idea.'}</p>
          </div>

          <form className="auth-form" onSubmit={submit}>
            {mode === 'register' && (
              <label className="auth-field">
                <span>Your name</span>
                <div className="auth-input-wrap"><UserRound size={17} /><input autoComplete="name" value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Ada Lovelace" required maxLength={100} /></div>
              </label>
            )}
            <label className="auth-field">
              <span>Email address</span>
              <div className="auth-input-wrap"><Mail size={17} /><input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required maxLength={255} /></div>
            </label>
            <label className="auth-field">
              <span>Password</span>
              <div className="auth-input-wrap"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === 'register' ? 'At least 12 characters' : 'Enter your password'} required minLength={mode === 'register' ? 12 : 1} maxLength={128} /><button type="button" className="auth-password-toggle" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
            </label>
            {(formError || error) && <p className="auth-error" role="alert">{formError ?? error}</p>}
            <button className="auth-submit" type="submit" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={17} />
            </button>
          </form>

          <p className="auth-switch">{mode === 'login' ? 'New to Folio?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setFormError(null); }} type="button">{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
          <div className="auth-security-note"><LockKeyhole size={14} /><span>Your password is sent over HTTPS and verified by Folio's API. We never store it on this device.</span></div>
          <div className="auth-panel-bottom"><BookOpen size={14} /><span>Made for the curious.</span></div>
        </div>
      </section>
    </main>
  );
}
