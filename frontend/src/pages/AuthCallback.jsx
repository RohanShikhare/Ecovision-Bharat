import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { authService } from '../services/authService';
import { BrandMark, Card, CardContent, Spinner } from '../components/ui';

export function AuthCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        console.log('OAuth callback triggered');
        await new Promise((resolve) => setTimeout(resolve, 500));
        await authService.handleOAuthCallback();
        const user = authService.getStoredUser();
        const userRole = user?.role || 'citizen';
        navigate(`/dashboard/${userRole}`, { replace: true });
      } catch (err) {
        console.error('OAuth callback error:', err);
        setError(err.error || 'Authentication failed');
        setTimeout(() => navigate('/login', { replace: true }), 3000);
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-paper text-ink flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6 animate-fade-up">
        <div className="flex justify-center">
          <BrandMark size="md" subtitle="Authentication" />
        </div>
        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-subtle flex items-center justify-center">
              {error ? (
                <AlertCircle className="w-7 h-7 text-[#B42318]" aria-hidden="true" />
              ) : (
                <Spinner size="md" label="Completing sign in" />
              )}
            </div>
            <h1 className="font-serif text-[32px] leading-[1.1] tracking-[-0.01em] text-ink">
              {error ? 'Authentication failed' : 'Completing sign in'}
            </h1>
            <p className="text-sm text-muted">
              {error || 'Verifying your authentication. Please wait...'}
            </p>
            {error && (
              <p className="text-xs text-muted">Redirecting back to login...</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
