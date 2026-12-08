'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { User } from 'firebase/auth';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithCustomToken,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import { auth }         from '@/lib/firebase';
import { useAuth }      from '@/hooks/useAuth';
import { useAppStore }  from '@/store/useAppStore';
import { Modal }        from '@/components/ui/Modal';
import { isValidUsername, isValidUsernameLookup, normalizeUsername } from '@/lib/usernames';

type AuthMode = 'login' | 'register';

export function AuthModal() {
  const { authModalOpen, closeAuthModal, pushToast } = useAppStore();
  const { user } = useAuth();
  const [mode,     setMode]     = useState<AuthMode>('login');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error,    setError]    = useState('');
  const [busy,     setBusy]     = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [pendingRegistrationUser, setPendingRegistrationUser] = useState<User | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        if (email.includes('@')) {
          await signInWithEmailAndPassword(auth, email, password);
        } else {
          const normalizedUsername = normalizeUsername(email);
          if (!isValidUsernameLookup(normalizedUsername)) {
            throw new Error('Invalid username or password.');
          }

          const response = await fetch('/api/auth/username-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: normalizedUsername, password }),
            cache: 'no-store',
          });
          const result = await response.json().catch(() => null) as { customToken?: string } | null;
          if (!response.ok || !result?.customToken) {
            throw new Error('Invalid username or password.');
          }
          await signInWithCustomToken(auth, result.customToken);
        }
        pushToast({ message: 'Logged in!', kind: 'success' });
        closeAuthModal();
      } else {
        const normalizedUsername = normalizeUsername(username);
        if (!isValidUsername(normalizedUsername)) {
          throw new Error('Username must be 3–20 characters using letters, numbers, or underscores.');
        }

        if (pendingRegistrationUser && auth.currentUser?.uid !== pendingRegistrationUser.uid) {
          throw new Error('Sign in to the account created for this registration, then retry setup.');
        }

        const currentAccount = auth.currentUser?.email?.toLowerCase() === email.trim().toLowerCase()
          ? auth.currentUser
          : null;
        const registrationUser = pendingRegistrationUser
          ? currentAccount ?? pendingRegistrationUser
          : currentAccount ?? (await createUserWithEmailAndPassword(auth, email, password)).user;
        setPendingRegistrationUser(registrationUser);

        const idToken = await registrationUser.getIdToken();
        const response = await fetch('/api/auth/register-profile', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ username: normalizedUsername }),
          cache: 'no-store',
        });

        const registrationResult = await response.json().catch(() => null) as { code?: string } | null;
        if (response.status === 409 && registrationResult?.code === 'username_taken') {
          throw new Error('Username is already taken. Choose another username and try again.');
        }
        if (response.status === 409 && registrationResult?.code === 'username_already_set') {
          throw new Error('This account already has a username. Retry with that username to finish setup.');
        }

        if (!response.ok) {
          throw new Error('Your account was created, but setup could not be confirmed. Retry registration to finish setup.');
        }

        setPendingRegistrationUser(null);
        pushToast({ message: 'Account created!', kind: 'success' });
        closeAuthModal();
      }
    } catch (err: unknown) {
      if (err instanceof Error && (
        err.message.startsWith('Invalid username')
        || err.message.startsWith('Username ')
        || err.message.startsWith('This account')
        || err.message.startsWith('Sign in to the account')
        || err.message.startsWith('Your account was created')
      )) {
        setError(err.message);
      } else if (mode === 'register') {
        setError('Unable to create or finish setting up the account. Check your details and try again.');
      } else {
        setError('Unable to sign in. Check your credentials and try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotPassword() {
    if (!email.includes('@')) { setError('Enter your email address first.'); return; }
    setError('');
    setResetBusy(true);
    try {
      await sendPasswordResetEmail(auth, email);
    } catch {
      // Keep account existence and Firebase error details out of the UI.
    } finally {
      setResetBusy(false);
    }
    pushToast({ message: 'If an account matches that address, a reset email will be sent.', kind: 'info' });
  }

  async function handleSignOut() {
    setBusy(true);
    setError('');
    try {
      await signOut(auth);
      closeAuthModal();
      pushToast({ message: 'Signed out.', kind: 'info' });
    } catch {
      setError('Unable to sign out right now. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const showAccount = Boolean(user && !pendingRegistrationUser);

  return (
    <Modal open={authModalOpen} onClose={closeAuthModal} maxWidth="max-w-5xl" ariaLabel={showAccount ? 'AniRealm account' : mode === 'login' ? 'Sign in to AniRealm' : 'Create an AniRealm account'}>
      <div className={`grid ${showAccount ? 'lg:grid-cols-1' : 'lg:grid-cols-[1fr_0.9fr]'}`}>
        {!showAccount && (
          <aside className="relative hidden min-h-[610px] overflow-hidden border-r border-white/[0.08] bg-[#120f1c] lg:flex lg:items-end" aria-label="AniRealm discovery artwork">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_28%_30%,rgba(141,94,240,0.28),transparent_38%),linear-gradient(145deg,#211831_0%,#100e18_56%,#0b0b11_100%)]" />
            <div className="absolute inset-x-0 top-0 h-3/4 overflow-hidden" aria-hidden="true">
              <svg viewBox="0 0 720 650" preserveAspectRatio="xMidYMid slice" className="h-full w-full opacity-90">
                <defs>
                  <linearGradient id="realm-sky" x1="0" x2="0.8" y1="0" y2="1"><stop stopColor="#8c63d9" stopOpacity=".34" /><stop offset="1" stopColor="#11101a" stopOpacity="0" /></linearGradient>
                  <linearGradient id="realm-hill" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#59407f" /><stop offset="1" stopColor="#15121f" /></linearGradient>
                </defs>
                <rect width="720" height="650" fill="url(#realm-sky)" />
                <circle cx="480" cy="205" r="84" fill="#d8c5ff" fillOpacity=".16" />
                <circle cx="480" cy="205" r="58" fill="#e8ddff" fillOpacity=".28" />
                <path d="M0 465 112 350l76 77 118-153 132 180 91-110 191 145v161H0Z" fill="url(#realm-hill)" fillOpacity=".82" />
                <path d="M0 532 141 427l89 78 107-104 99 118 130-90 154 118v103H0Z" fill="#0c0b12" fillOpacity=".88" />
                <g fill="#eee6ff" fillOpacity=".7"><circle cx="95" cy="115" r="2"/><circle cx="204" cy="78" r="1.7"/><circle cx="333" cy="146" r="2"/><circle cx="585" cy="95" r="1.6"/><circle cx="638" cy="263" r="2"/><circle cx="130" cy="261" r="1.5"/><circle cx="405" cy="52" r="1.4"/></g>
                <path d="M335 650V375c0-82 66-148 148-148s148 66 148 148v275" fill="none" stroke="#c7a6ff" strokeOpacity=".22" strokeWidth="2" />
                <path d="M364 650V389c0-66 53-119 119-119s119 53 119 119v261" fill="none" stroke="#d6c2ff" strokeOpacity=".14" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="relative z-[1] max-w-lg px-10 pb-12">
              <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-violet-200">ANI REALM · YOUR NEXT STORY</span>
              <p className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-white">A world of stories,<br /><span className="text-violet-200">ready to discover.</span></p>
              <p className="mt-4 max-w-sm text-sm leading-7 text-violet-100/70">Find new anime, manga, and novels, then keep your favorites together in one personal library.</p>
              <div className="mt-7 h-px w-20 bg-gradient-to-r from-violet-300/70 to-transparent" />
            </div>
          </aside>
        )}
      <div className="relative overflow-hidden px-6 py-8 sm:px-8 sm:py-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(139,92,246,0.13),transparent_52%)]" aria-hidden="true" />
        <div className="relative">
        <div className="mb-5 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-violet-300">AniRealm</p>
          <span className="mt-2 inline-flex items-center rounded-full border border-violet-200/15 bg-violet-300/[0.06] px-3 py-1 text-[10px] font-semibold tracking-[0.14em] text-violet-100/70">DISCOVER YOUR NEXT STORY</span>
        </div>
        <h2 className="mb-6 text-center text-3xl font-extrabold tracking-tight">
          {showAccount ? 'Your Account' : mode === 'login' ? 'Sign In' : 'Create Account'}
        </h2>

        {showAccount && user ? (
          <div className="space-y-5 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-violet-300/20 bg-violet-300/10 text-2xl text-violet-100" aria-hidden>
              <i className="fas fa-user" />
            </div>
            <p className="break-all text-sm text-neutral-300">{user.email ?? 'Signed in to AniRealm'}</p>
            <Link href="/collection" onClick={closeAuthModal} className="flex min-h-11 w-full items-center justify-center rounded-xl border border-violet-200/20 bg-violet-300/10 text-sm font-semibold text-violet-100 transition-colors hover:bg-violet-300/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200 motion-reduce:transition-none">
              Open my library
            </Link>
            <button
              type="button"
              onClick={() => { void handleSignOut(); }}
              disabled={busy}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3.5 text-sm font-bold text-white transition-colors hover:border-violet-300/30 hover:bg-violet-300/[0.08] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
            >
              {busy ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        ) : (
          <>

        {error && (
          <p id="auth-error" className="mb-4 rounded-lg bg-danger/10 px-3 py-2 text-center text-sm text-danger" role="alert">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" aria-describedby={error ? 'auth-error' : undefined}>
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-username" className="text-xs font-semibold text-neutral-300">Username</label>
              <input
                id="auth-username"
                className={`${inputCls} auth-field`}
                placeholder="3–20 letters, numbers, or underscores"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                maxLength={20}
                aria-invalid={Boolean(error)}
                required
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="text-xs font-semibold text-neutral-300">{mode === 'register' ? 'Email address' : 'Email or username'}</label>
            <input
              id="auth-email"
              className={`${inputCls} auth-field`}
              placeholder={mode === 'register' ? 'you@example.com' : 'Email or username'}
              type={mode === 'register' ? 'email' : 'text'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={320}
              required
              aria-invalid={Boolean(error)}
              autoComplete={mode === 'register' ? 'email' : 'username'}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="text-xs font-semibold text-neutral-300">Password</label>
            <div className="relative">
              <input
                id="auth-password"
                className={`${inputCls} auth-field pr-16`}
                placeholder="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={mode === 'register' ? 6 : undefined}
                maxLength={4096}
                required
                aria-invalid={Boolean(error)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="absolute inset-y-0 right-2 my-auto h-9 rounded-lg px-2 text-xs font-semibold text-neutral-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {mode === 'login' && (
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={resetBusy || busy}
              className="-mt-2 rounded text-right text-xs text-neutral-400 transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 disabled:cursor-wait disabled:opacity-60"
            >
              {resetBusy ? 'Sending reset email…' : 'Forgot password?'}
            </button>
          )}

          <button
            type="submit"
            disabled={busy}
            className="min-h-12 w-full rounded-xl bg-primary py-3.5 text-sm font-extrabold text-white
                       transition-[background-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:bg-violet-500 hover:shadow-[0_8px_22px_rgba(91,55,172,0.28)]
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
          >
            {busy ? <><i className="fas fa-circle-notch mr-2 animate-spin" aria-hidden />Please wait…</> : mode === 'login' ? 'Sign In' : 'Register'}
          </button>
        </form>

        <p className="text-center text-sm text-neutral-400 mt-5">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            disabled={busy || resetBusy}
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
            className="rounded text-primary font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 disabled:opacity-60"
          >
            {mode === 'login' ? 'Register here' : 'Sign in here'}
          </button>
        </p>
          </>
        )}
        </div>
      </div>
      </div>
    </Modal>
  );
}

const inputCls = `
  w-full rounded-xl border border-white/10 bg-white/[0.045] px-4 py-3.5 text-sm text-white
  placeholder:text-neutral-500 focus:border-violet-300/55 focus:bg-violet-300/[0.04]
  focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/35
  transition-[border-color,background-color,box-shadow] duration-150 motion-reduce:transition-none
`;
