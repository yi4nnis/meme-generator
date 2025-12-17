'use client';

import { useState } from 'react';
import { db } from '@/lib/instantdb';
import { useRouter } from 'next/navigation';

export default function AuthForm() {
  const [email, setEmail] = useState('');
  const [magicCode, setMagicCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await db.auth.sendMagicCode({ email });
      setCodeSent(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send magic code');
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await db.auth.signInWithMagicCode({ email, code: magicCode });
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <h2 className="auth-title">Sign In</h2>
      {!codeSent ? (
        <form className="auth-form" onSubmit={handleSendCode}>
          <input
            type="email"
            className="auth-input"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {error && <div className="auth-error">{error}</div>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Sending...' : 'Send Magic Code'}
          </button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={handleSignIn}>
          <p style={{ marginBottom: '16px', color: 'var(--text-secondary)' }}>
            We sent a magic code to {email}. Please check your email and enter the code below.
          </p>
          <input
            type="text"
            className="auth-input"
            placeholder="Magic Code"
            value={magicCode}
            onChange={(e) => setMagicCode(e.target.value)}
            required
          />
          {error && <div className="auth-error">{error}</div>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setCodeSent(false);
              setMagicCode('');
              setError('');
            }}
            style={{ marginTop: '8px' }}
          >
            Use Different Email
          </button>
        </form>
      )}
    </div>
  );
}

