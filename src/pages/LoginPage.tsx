import { useState } from 'react';
import { CRED } from '../data/catalog';
import type { Role } from '../types';

interface LoginPageProps {
  target: 'admin' | 'supplier';
  onLogin: (role: Exclude<Role, ''>) => void;
}

export function LoginPage({ target, onLogin }: LoginPageProps) {
  const isSup = target === 'supplier';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  const submit = () => {
    const u = email.trim().toLowerCase();
    const match = CRED.find((x) => x.u === u && x.p === password);
    if (!match) {
      setError(true);
      return;
    }
    setError(false);
    onLogin(match.r);
  };

  return (
    <div className="mx-auto my-[clamp(12px,6vh,60px)] max-w-[380px] rounded-[18px] border border-line bg-white p-[26px]">
      <h1 className="mb-[6px] text-[28px] font-medium leading-[1.15] tracking-[-0.02em]">
        {isSup ? 'Supply Chain' : 'Administrator'}
      </h1>
      <p className="mb-[18px] text-mut">
        {isSup
          ? 'Sign in to update the jerseys you have in stock.'
          : 'Sign in to manage orders, products and settings.'}
      </p>
      <label>
        Email
        <input
          type="text"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          autoComplete="username"
          placeholder="Email"
          aria-label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
        />
      </label>
      <label>
        Password
        <input
          type="password"
          autoComplete="current-password"
          placeholder="Password"
          aria-label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
        />
      </label>
      <div
        role="alert"
        hidden={!error}
        className="mt-3 rounded-[10px] bg-[#fff3f3] px-[14px] py-[10px] font-medium text-accent"
      >
        Wrong email or password. Please try again.
      </div>
      <button
        type="button"
        onClick={submit}
        className="mt-4 inline-flex min-h-[54px] w-full items-center justify-center gap-2 border-ink bg-ink text-[16px] font-medium text-white hover:bg-black"
      >
        Log in
      </button>
    </div>
  );
}
