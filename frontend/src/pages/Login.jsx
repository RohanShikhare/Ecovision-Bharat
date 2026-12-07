import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  ChevronDown,
  LogIn,
  RotateCcw,
  Settings,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react';
import { authService } from '../services/authService';
import { AuthLayout } from '../components/AuthLayout';
import { Button, Card, CardContent, CardFooter, FormField, Input } from '../components/ui';
import { getRoleHome, ROLE_HOME } from '../lib/roles';

const IS_OFFLINE_MODE = import.meta.env.VITE_OFFLINE_MODE === 'true';

const ROLE_META = {
  citizen: { label: 'Citizen', icon: User, route: ROLE_HOME.citizen },
  officer: { label: 'Ward Officer', icon: ShieldCheck, route: ROLE_HOME.officer },
  sanitation_worker: { label: 'Sanitation Worker', icon: Wrench, route: ROLE_HOME.sanitation_worker },
  commissioner: { label: 'Commissioner', icon: Building2, route: ROLE_HOME.commissioner },
  admin: { label: 'Admin', icon: Settings, route: ROLE_HOME.admin },
};

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [offlineAccounts, setOfflineAccounts] = useState([]);
  const [offlineNotice, setOfflineNotice] = useState('');
  const [demoOpen, setDemoOpen] = useState(false);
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
          navigate(getRoleHome(userRole));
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
      navigate('/role-selection');
    } catch (err) {
      setError(err.error || 'Login failed');
    } finally {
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
      navigate(getRoleHome(role));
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

  const uniqueRoleAccounts = offlineAccounts.filter(
    (acc, idx, arr) => arr.findIndex((x) => x.role === acc.role) === idx
  );

  return (
    <AuthLayout>
      <Card>
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-serif text-[32px] md:text-[40px] leading-[1.1] tracking-[-0.01em] text-ink">
              Welcome back
            </h1>
            <p className="text-sm text-muted mt-1">
              Sign in to access your EcoVision Bharat workspace.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#F7BEBA] bg-[#FEE4E2] px-3.5 py-3 text-sm text-[#B42318]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Email address" required>
              <Input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                autoComplete="email"
              />
            </FormField>

            <FormField label="Password" required>
              <Input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                autoComplete="current-password"
              />
            </FormField>

            <Button type="submit" variant="primary" loading={loading} className="w-full mt-2">
              {!loading && <LogIn className="w-4 h-4" aria-hidden="true" />}
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            </Button>
          </form>
        </CardContent>

        <CardFooter className="text-center">
          <p className="text-sm text-muted">
            Don&apos;t have an account?{' '}
            <Link
              to="/signup"
              className="font-semibold text-forest hover:text-forest-hover underline underline-offset-4"
            >
              Create one
            </Link>
          </p>
        </CardFooter>
      </Card>

      {IS_OFFLINE_MODE && (
        <div className="rounded-2xl border border-edge bg-white shadow-soft overflow-hidden">
          <button
            type="button"
            onClick={() => setDemoOpen((prev) => !prev)}
            aria-expanded={demoOpen}
            className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left min-h-[44px] hover:bg-subtle/60 transition-colors"
          >
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-forest">
                Offline Testing
              </span>
              <span className="block text-sm font-medium text-ink">
                Quick demo access ({uniqueRoleAccounts.length} roles)
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-muted transition-transform duration-200 ${
                demoOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {demoOpen && (
            <div className="px-5 pb-5 pt-2 border-t border-edge space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted">
                  Demo password: <span className="font-semibold text-ink">password123</span>
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleResetDemoData}
                  disabled={loading}
                  className="shrink-0 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Dummy DB</span>
                </Button>
              </div>

              {offlineNotice && (
                <p
                  role="status"
                  className="text-xs font-medium text-[#1F633B] bg-[#E1F3E8] border border-[#BBE0C9] rounded-lg px-3 py-2"
                >
                  {offlineNotice}
                </p>
              )}

              <div className="divide-y divide-edge rounded-xl border border-edge bg-paper/40 overflow-hidden">
                {uniqueRoleAccounts.map((acc) => {
                  const meta = ROLE_META[acc.role] || { label: acc.role, icon: User };
                  const Icon = meta.icon;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={loading}
                      onClick={() => handleQuickDemoLogin(acc)}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[44px] text-left hover:bg-forest-tint/60 transition-colors disabled:opacity-50"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-forest-tint text-forest flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm font-semibold text-ink whitespace-nowrap">
                            {meta.label}
                          </span>
                          <span className="block text-xs text-muted truncate">{acc.email}</span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest shrink-0">
                        Enter
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-muted leading-relaxed">
                Role switch passwords: officer123, sanitation123, commissioner123, admin123
              </p>
            </div>
          )}
        </div>
      )}
    </AuthLayout>
  );
}
