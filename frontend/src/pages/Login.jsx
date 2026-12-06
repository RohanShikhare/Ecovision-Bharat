import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/authService';

const IS_OFFLINE_MODE = import.meta.env.VITE_OFFLINE_MODE === 'true';

const ROLE_META = {
  citizen: { label: 'Citizen', icon: '👤', route: '/dashboard/citizen' },
  officer: { label: 'Ward Officer', icon: '👮', route: '/dashboard/officer' },
  sanitation_worker: { label: 'Sanitation Worker', icon: '🧹', route: '/dashboard/sanitation-worker' },
  commissioner: { label: 'Commissioner', icon: '👔', route: '/dashboard/commissioner' },
  admin: { label: 'Admin', icon: '⚙️', route: '/dashboard/admin' },
};

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [offlineAccounts, setOfflineAccounts] = useState([]);
  const [offlineNotice, setOfflineNotice] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!IS_OFFLINE_MODE) return;
    authService
      .getOfflineAccounts()
      .then((res) => setOfflineAccounts(res.accounts || []))
      .catch(() => {});
  }, []);

  // Check for OAuth callback
  useEffect(() => {
    const checkAuthCallback = async () => {
      const hash = window.location.hash;
      if (hash.includes('access_token')) {
        try {
          setLoading(true);
          await authService.handleOAuthCallback();
          const user = authService.getStoredUser();
          const userRole = user?.role || 'citizen';
          navigate(`/dashboard/${userRole}`);
        } catch (err) {
          setError(err.error || 'Authentication failed');
        } finally {
          setLoading(false);
        }
      }
    };
    checkAuthCallback();
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await authService.login(email, password);
      console.log('Login successful:', result);
      
      // Redirect to role selection page instead of dashboard
      navigate('/role-selection');
    } catch (err) {
      setError(err.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await authService.loginWithGoogle();
      // Supabase will redirect to callback URL automatically
    } catch (err) {
      setError(err.error || 'Google login failed');
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (account) => {
    setError('');
    setOfflineNotice('');
    setLoading(true);
    try {
      const result = await authService.login(account.email, account.password);
      const role = result?.user?.role || account.role || 'citizen';
      localStorage.setItem('userRole', role);
      navigate(ROLE_META[role]?.route || `/dashboard/${role}`);
    } catch (err) {
      setError(err.error || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResetDemoData = async () => {
    setError('');
    setOfflineNotice('');
    try {
      await authService.resetOfflineData();
      const res = await authService.getOfflineAccounts();
      setOfflineAccounts(res.accounts || []);
      setOfflineNotice('Offline dummy database reset to initial state.');
    } catch (err) {
      setError(err.error || 'Failed to reset offline data');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center px-4 py-12">
      {/* Background decorative element */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-100 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent-100 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
      </div>

      <div className="relative w-full max-w-md">
        {/* Card */}
        <div className="card bg-white shadow-lg">
          {/* Header */}
          <div className="px-8 pt-8 pb-6 border-b border-dark-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-primary rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v2h8v-2zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-2a4 4 0 00-8 0v2a2 2 0 002 2h4a2 2 0 002-2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-dark-900">Welcome Back</h1>
                <p className="text-sm text-dark-500">EcoVision Bharat & LiFE Platform</p>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="px-8 py-8">
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <span className="text-sm text-red-700">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email Field */}
              <div>
                <label className="label-text">Email Address</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  className="input-field"
                />
              </div>

              {/* Password Field */}
              <div>
                <label className="label-text">Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className="input-field"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full mt-6 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Signing in...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                    </svg>
                    Sign In
                  </>
                )}
              </button>

              {/* Google Login - Disabled for now */}
              {/* 
              <div className="relative my-8">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-dark-200"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-3 bg-white text-dark-600">Or continue with</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full px-4 py-3 border-2 border-dark-200 text-dark-700 font-semibold rounded-lg hover:border-primary-400 hover:bg-primary-50 transition-all duration-200 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#EA4335" d="M10.533 6.064c.607-.609 1.591-1.064 2.925-1.064 1.807 0 3.383.836 4.377 2.164l3.259-3.202C18.369 1.633 15.626 0 12.458 0 8.933 0 5.864 1.938 4.327 4.848l3.206 2.216z"/>
                  <path fill="#34A853" d="M4.327 4.848C3.201 7.087 2.5 9.632 2.5 12.386 2.5 15.14 3.201 17.685 4.327 19.924l3.206-2.216c-.713-1.319-1.12-2.87-1.12-4.322s.407-3.003 1.12-4.322l-3.206-2.216z"/>
                  <path fill="#FBBC04" d="M12.458 24c3.168 0 5.911-1.054 7.917-3.074l-3.206-2.216c-.944.878-2.355 1.507-4.711 1.507-2.334 0-4.318-.455-5.925-1.064l-3.206 2.216C5.864 22.062 8.933 24 12.458 24z"/>
                  <path fill="#4285F4" d="M24 12.386c0-.943-.067-1.844-.165-2.717H12.458v5.234h6.801c-.292 1.508-1.32 2.78-2.82 3.616l3.206 2.216c2.002-1.853 3.355-4.572 3.355-7.349z"/>
                </svg>
                Sign in with Google
              </button>
              */}
            </form>
          </div>

          {/* Footer */}
          <div className="px-8 py-6 bg-primary-50 border-t border-primary-100 rounded-b-xl">
            <p className="text-sm text-dark-600 text-center">
              Don't have an account?{' '}
              <Link to="/signup" className="text-primary-600 font-semibold hover:text-primary-700 transition-colors">
                Create one
              </Link>
            </p>
          </div>
        </div>

        {/* Offline Testing Quick Access Panel */}
        {IS_OFFLINE_MODE && (
          <div className="mt-6 card bg-amber-50 border border-amber-200 shadow-md p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-800">Offline Testing Mode</p>
                <p className="text-sm font-semibold text-dark-900">1-Click Demo Login (Dummy Data)</p>
              </div>
              <button
                type="button"
                onClick={handleResetDemoData}
                disabled={loading}
                className="px-2.5 py-1 text-xs font-semibold rounded-md bg-white border border-amber-300 text-amber-800 hover:bg-amber-100"
              >
                Reset Dummy DB
              </button>
            </div>

            {offlineNotice && (
              <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2.5 py-1.5 font-medium">
                {offlineNotice}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {offlineAccounts
                .filter((acc, idx, arr) => arr.findIndex((x) => x.role === acc.role) === idx)
                .map((acc) => {
                  const meta = ROLE_META[acc.role] || { label: acc.role, icon: '👤' };
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={loading}
                      onClick={() => handleQuickDemoLogin(acc)}
                      className="text-left p-2.5 rounded-lg bg-white border border-amber-200 hover:border-primary-400 hover:bg-primary-50 transition-all disabled:opacity-50"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-dark-900">
                          {meta.icon} {meta.label}
                        </span>
                        <span className="text-[10px] font-semibold text-primary-700">Enter →</span>
                      </div>
                      <p className="text-[11px] text-dark-500 truncate mt-0.5">{acc.email}</p>
                    </button>
                  );
                })}
            </div>
            <p className="text-[11px] text-amber-800">
              All demo passwords: <code>password123</code> · Role switch passwords: <code>officer123</code>, <code>sanitation123</code>, <code>commissioner123</code>, <code>admin123</code>
            </p>
          </div>
        )}

        {/* Info Cards */}
        <div className="mt-8 grid grid-cols-2 gap-4">
          <div className="card p-4 text-center">
            <svg className="w-6 h-6 text-primary-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm font-semibold text-dark-700">Secure</p>
          </div>
          <div className="card p-4 text-center">
            <svg className="w-6 h-6 text-accent-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <p className="text-sm font-semibold text-dark-700">Fast</p>
          </div>
        </div>
      </div>
    </div>
  );
}
