import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, GraduationCap, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ENGINEERING_BRANCHES,
  STUDY_YEARS,
  type EngineeringBranch,
  type StudyYear,
  type UserRole,
} from '../types/pathpilot';

interface AuthPageProps {
  mode: 'login' | 'register';
}

export function AuthPage({ mode }: AuthPageProps) {
  const { login, demoLogin, register } = useApp();
  const navigate = useNavigate();

  const [role, setRole] = useState<UserRole>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [branch, setBranch] = useState<EngineeringBranch>('CSE');
  const [year, setYear] = useState<StudyYear>('3rd Year');
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const navigateByRole = (targetRole: UserRole) => {
    navigate(targetRole === 'admin' ? '/admin/dashboard' : '/student/dashboard');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register' && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && !dpdpConsent) {
      setError('Please confirm DPDP Act 2023 privacy consent to create your account.');
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      const result =
        mode === 'login'
          ? login(email, password, role)
          : register({
              name,
              email,
              password,
              role,
              branch,
              year,
              dpdpConsent,
            });
      setSubmitting(false);

      if (!result.ok) {
        setError(result.error ?? 'Authentication failed. Please try again.');
        return;
      }
      navigateByRole(role);
    }, 180);
  };

  const handleDemoLogin = (targetRole: UserRole) => {
    setError(null);
    demoLogin(targetRole);
    navigateByRole(targetRole);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-12">
        {/* Left Academic Overview Panel */}
        <div className="flex flex-col justify-between border-b border-slate-200 bg-white px-6 py-8 sm:px-10 lg:col-span-5 lg:border-b-0 lg:border-r lg:px-12 lg:py-12">
          <div>
            <div className="flex items-center gap-2.5">
              <Compass className="h-6 w-6 text-indigo-600" aria-hidden="true" />
              <span className="text-xl font-bold tracking-tight text-slate-900">PathPilot</span>
            </div>

            <h1 className="mt-10 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              Transparent career readiness for engineering students.
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-600">
              Measure your exact skill gaps against industry-benchmarked engineering roles using an
              open, deterministic formula—with zero black-box AI scoring.
            </p>

            <div className="mt-10 border-t border-slate-200 pt-8">
              <p className="text-xs font-medium text-slate-500">Weighted Gap Score Formula</p>
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3.5 font-mono text-sm text-slate-800">
                G = [ Σ w(i) · max(0, r(i) − s(i)) ] / [ Σ w(i) · r(i) ]
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Every score is clamped with max(0, r(i) − s(i)) so strengths in one skill never hide
                critical gaps in another. Readiness equals 1 − G.
              </p>
            </div>

            <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-200 pt-6">
              <div>
                <dt className="text-xs text-slate-500">Target Roles</dt>
                <dd className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  5
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Curated Guides</dt>
                <dd className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  30+
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Cohort View</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900">Anonymised</dd>
              </div>
            </dl>
          </div>

          <p className="mt-10 text-xs text-slate-500">PathPilot — Societal Project (1BSOP308)</p>
        </div>

        {/* Right Auth Form Panel */}
        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
          <div className="w-full max-w-md">
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900">
                    {mode === 'login' ? 'Sign in to PathPilot' : 'Create your account'}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {mode === 'login'
                      ? 'Choose your role to continue to your dashboard.'
                      : 'Register with role selection and privacy consent.'}
                  </p>
                </div>
              </div>

              {/* Role Toggle Segmented Control */}
              <div
                className="mt-6 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
                role="tablist"
                aria-label="Account role"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === 'student'}
                  onClick={() => {
                    setRole('student');
                    setError(null);
                  }}
                  className={`flex min-h-[40px] items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    role === 'student'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Student
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === 'admin'}
                  onClick={() => {
                    setRole('admin');
                    setError(null);
                  }}
                  className={`flex min-h-[40px] items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    role === 'admin'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Admin / Faculty
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={role === 'admin' ? 'Dr. R. Deshmukh' : 'Ananya Sharma'}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      required
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Institutional Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      role === 'admin' ? 'faculty@pathpilot.edu' : 'student@pathpilot.edu'
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    required
                  />
                </div>

                {mode === 'register' && role === 'student' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="auth-branch"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Branch
                      </label>
                      <select
                        id="auth-branch"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value as EngineeringBranch)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      >
                        {ENGINEERING_BRANCHES.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="auth-year"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Year
                      </label>
                      <select
                        id="auth-year"
                        value={year}
                        onChange={(e) => setYear(e.target.value as StudyYear)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      >
                        {STUDY_YEARS.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {mode === 'register' && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-700">
                      <input
                        type="checkbox"
                        checked={dpdpConsent}
                        onChange={(e) => setDpdpConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>
                        <strong className="font-semibold text-slate-900">
                          DPDP Act 2023 Privacy Consent:
                        </strong>{' '}
                        I consent to storing my skill assessment locally for personalised roadmap
                        generation. Only strictly anonymised aggregate metrics (without name or
                        email) are included in Faculty Cohort Analytics.
                      </span>
                    </label>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  {submitting
                    ? mode === 'login'
                      ? 'Signing in...'
                      : 'Creating account...'
                    : mode === 'login'
                      ? `Sign in as ${role === 'admin' ? 'Faculty' : 'Student'}`
                      : 'Create Account'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              {/* Demo Quick-Login Buttons */}
              <div className="mt-6 border-t border-slate-200 pt-5">
                <p className="text-xs font-medium text-slate-500">Quick Evaluation Access</p>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleDemoLogin('student')}
                    className="flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 whitespace-nowrap"
                  >
                    <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                    Demo Student Login
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemoLogin('admin')}
                    className="flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 whitespace-nowrap"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Demo Faculty Login
                  </button>
                </div>
              </div>

              <p className="mt-6 text-center text-sm text-slate-600">
                {mode === 'login' ? (
                  <>
                    New to PathPilot?{' '}
                    <Link
                      to="/register"
                      className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                    >
                      Register an account
                    </Link>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <Link
                      to="/login"
                      className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                    >
                      Sign in
                    </Link>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
