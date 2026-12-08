import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { requestCode, verifyCode } from '@/lib/api';
import { useAuth } from '@/auth/AuthContext';

export function LoginScreen() {
  const { signInWithCustomToken } = useAuth();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmitEmail(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await requestCode(email.trim());
      setStep('code');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send a code. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function onSubmitCode(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const customToken = await verifyCode(email.trim(), code.trim());
      await signInWithCustomToken(customToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Left panel */}
      <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-brand-900 p-12 lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(600px 400px at 20% 10%, rgba(123,191,187,0.35), transparent 60%), radial-gradient(500px 500px at 90% 90%, rgba(43,130,127,0.5), transparent 60%)',
          }}
        />
        <div className="relative flex items-center gap-2.5 text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
            <Store size={17} />
          </span>
          <span className="font-display text-lg font-700 tracking-tight">Northbound</span>
        </div>

        <div className="relative">
          <h2 className="max-w-md font-display text-4xl font-700 leading-[1.15] tracking-tight text-white">
            Your store, at a glance.
          </h2>
          <p className="mt-4 max-w-sm text-[15px] leading-6 text-brand-100/80">
            Track income, manage products and coupons, and keep every order moving — all from one
            calm, focused place.
          </p>
          <div className="mt-10 space-y-4">
            {[
              { icon: ShieldCheck, text: 'Protected by one-time email codes' },
              { icon: Lock, text: 'Every action stays on your admin account' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-[13px] text-brand-100/90">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <Icon size={15} />
                </span>
                {text}
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-brand-100/50">
          Admin access only · Codes expire after 10 minutes
        </p>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-1 items-center justify-center bg-ink-50 px-6 py-12">
        <div className="w-full max-w-sm animate-fade-up">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Store size={17} />
            </span>
            <span className="font-display text-lg font-700 tracking-tight text-ink-900">
              Northbound
            </span>
          </div>

          {step === 'email' ? (
            <>
              <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200">
                <Mail size={12} />
                Sign in with email
              </span>
              <h1 className="font-display text-2xl font-700 tracking-tight text-ink-900">
                Admin sign-in
              </h1>
              <p className="mt-2 text-sm leading-6 text-ink-500">
                Enter your admin email and we'll send a six-digit code. Only addresses on the admin
                list can sign in.
              </p>
              <form onSubmit={onSubmitEmail} className="mt-7 space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-medium text-ink-700">
                    Admin email
                  </span>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
                    />
                    <input
                      type="email"
                      required
                      autoFocus
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@example.com"
                      className="focus-ring w-full rounded-lg border border-ink-200 bg-white py-2.5 pl-10 pr-3 text-sm text-ink-900 placeholder-ink-400 transition-colors hover:border-ink-300 focus:border-brand-500"
                    />
                  </div>
                </label>
                {error && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-[13px] text-rose-700 ring-1 ring-inset ring-rose-200">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="focus-ring flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white shadow-soft transition-all hover:bg-brand-700 active:scale-[0.99] disabled:opacity-60"
                >
                  {busy ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <>
                      Send code
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  setStep('email');
                  setError(null);
                  setCode('');
                }}
                className="focus-ring mb-5 inline-flex items-center gap-1.5 rounded-lg text-[13px] font-medium text-ink-500 transition-colors hover:text-ink-800"
              >
                <ArrowLeft size={14} />
                Use a different email
              </button>
              <h1 className="font-display text-2xl font-700 tracking-tight text-ink-900">
                Check your inbox
              </h1>
              <p className="mt-2 text-sm leading-6 text-ink-500">
                We sent a six-digit code to{' '}
                <span className="font-medium text-ink-800">{email}</span>. It expires in 10
                minutes.
              </p>
              <form onSubmit={onSubmitCode} className="mt-7 space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-medium text-ink-700">
                    Verification code
                  </span>
                  <div className="relative">
                    <KeyRound
                      size={16}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]*"
                      maxLength={6}
                      required
                      autoFocus
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="focus-ring tabular w-full rounded-lg border border-ink-200 bg-white py-2.5 pl-10 pr-3 text-lg font-600 tracking-[0.4em] text-ink-900 placeholder-ink-300 transition-colors hover:border-ink-300 focus:border-brand-500"
                    />
                  </div>
                </label>
                {error && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-[13px] text-rose-700 ring-1 ring-inset ring-rose-200">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={busy || code.length !== 6}
                  className="focus-ring flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white shadow-soft transition-all hover:bg-brand-700 active:scale-[0.99] disabled:opacity-60"
                >
                  {busy ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <>
                      Verify and sign in
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
