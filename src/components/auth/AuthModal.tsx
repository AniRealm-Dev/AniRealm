'use client';

import { useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
} from 'firebase/auth';
import {
  doc, getDoc, setDoc,
} from 'firebase/firestore';
import { auth, db }     from '@/lib/firebase';
import { useAppStore }  from '@/store/useAppStore';
import { Modal }        from '@/components/ui/Modal';

type AuthMode = 'login' | 'register';

export function AuthModal() {
  const { authModalOpen, closeAuthModal, pushToast } = useAppStore();
  const [mode,     setMode]     = useState<AuthMode>('login');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error,    setError]    = useState('');
  const [busy,     setBusy]     = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        let resolvedEmail = email;
        if (!email.includes('@')) {
          const snap = await getDoc(doc(db, 'usernames', email.toLowerCase()));
          if (!snap.exists()) throw new Error('Username not found. Try your full email address.');
          resolvedEmail = snap.data().email;
        }
        await signInWithEmailAndPassword(auth, resolvedEmail, password);
        pushToast({ message: 'Logged in!', kind: 'success' });
        closeAuthModal();
      } else {
        if (!username || username.includes('@')) throw new Error("Username cannot contain '@'.");
        const usernameRef = doc(db, 'usernames', username.toLowerCase());
        const snap = await getDoc(usernameRef);
        if (snap.exists()) throw new Error('Username already taken.');

        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await Promise.all([
          setDoc(usernameRef, { email: email.toLowerCase(), uid: cred.user.uid }),
          setDoc(doc(db, 'users', cred.user.uid), {
            username,
            email:      email.toLowerCase(),
            collection: [],
            createdAt:  Date.now(),
          }),
        ]);
        pushToast({ message: 'Account created!', kind: 'success' });
        closeAuthModal();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred.');
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotPassword() {
    if (!email.includes('@')) { setError('Enter your email address first.'); return; }
    await sendPasswordResetEmail(auth, email);
    pushToast({ message: 'Reset email sent!', kind: 'info' });
  }

  return (
    <Modal open={authModalOpen} onClose={closeAuthModal} maxWidth="max-w-md">
      <div className="px-8 py-10">
        <h2 className="text-3xl font-extrabold text-center mb-6">
          {mode === 'login' ? 'Sign In' : 'Register'}
        </h2>

        {error && (
          <p className="text-danger text-sm text-center mb-4 bg-danger/10 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mode === 'register' && (
            <input
              className={inputCls}
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          )}

          <input
            className={inputCls}
            placeholder={mode === 'register' ? 'Email Address' : 'Email or Username'}
            type={mode === 'register' ? 'email' : 'text'}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="username"
          />

          <input
            className={inputCls}
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />

          {mode === 'login' && (
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-right text-xs text-neutral-400 hover:text-primary transition -mt-2"
            >
              Forgot Password?
            </button>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-primary text-white py-3.5 rounded-xl font-extrabold text-sm
                       hover:shadow-[0_0_20px_rgba(108,92,231,0.6)] hover:scale-[1.01] transition-all
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Register'}
          </button>
        </form>

        <p className="text-center text-sm text-neutral-400 mt-5">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
            className="text-primary font-semibold hover:underline"
          >
            {mode === 'login' ? 'Register here' : 'Sign in here'}
          </button>
        </p>
      </div>
    </Modal>
  );
}

const inputCls = `
  w-full px-4 py-3.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm
  placeholder:text-neutral-500 focus:outline-none focus:border-primary
  focus:bg-primary/5 focus:shadow-[0_0_20px_rgba(108,92,231,0.3)]
  transition-all duration-300
`;
