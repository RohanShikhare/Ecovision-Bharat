import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, UserPlus } from 'lucide-react';
import { authService } from '../services/authService';
import { AuthLayout } from '../components/AuthLayout';
import { Button, Card, CardContent, CardFooter, FormField, Input, Spinner } from '../components/ui';

export function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  // Check for OAuth callback
  useEffect(() => {
    const checkAuthCallback = async () => {
      const hash = window.location.hash;
      if (hash.includes('access_token')) {
        try {
          setLoading(true);
          await authService.handleOAuthCallback();
          setSuccess(true);
          setTimeout(() => navigate('/role-selection'), 1500);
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
      await authService.signup(email, password, fullName);
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.error || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthLayout>
        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#E1F3E8] text-[#1F633B] flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>
            <h1 className="font-serif text-[32px] leading-[1.1] tracking-[-0.01em] text-ink">
              Account created
            </h1>
            <p className="text-sm text-muted">
              Your citizen account is ready. Redirecting to sign in...
            </p>
            <div className="pt-2 flex justify-center">
              <Spinner size="md" label="Redirecting to login" />
            </div>
          </CardContent>
        </Card>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <Card>
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-serif text-[32px] md:text-[40px] leading-[1.1] tracking-[-0.01em] text-ink">
              Create your account
            </h1>
            <p className="text-sm text-muted mt-1">
              Join EcoVision Bharat to report local waste and track cleanups.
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
            <FormField label="Full name" required>
              <Input
                type="text"
                placeholder="Your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                disabled={loading}
                autoComplete="name"
              />
            </FormField>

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

            <FormField
              label="Password"
              hint="Use at least 8 characters with a mix of letters and numbers."
              required
            >
              <Input
                type="password"
                placeholder="Min. 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
                disabled={loading}
                autoComplete="new-password"
              />
            </FormField>

            <Button type="submit" variant="primary" loading={loading} className="w-full mt-2">
              {!loading && <UserPlus className="w-4 h-4" aria-hidden="true" />}
              <span>{loading ? 'Creating account...' : 'Create Account'}</span>
            </Button>
          </form>
        </CardContent>

        <CardFooter className="text-center">
          <p className="text-sm text-muted">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-forest hover:text-forest-hover underline underline-offset-4"
            >
              Sign in
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
