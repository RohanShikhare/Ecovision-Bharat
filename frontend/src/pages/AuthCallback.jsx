import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';

export function AuthCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        console.log('OAuth callback triggered');
        console.log('Current URL:', window.location.href);
        
        // Wait a moment for Supabase to process the hash
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Handle OAuth callback from Supabase
        const result = await authService.handleOAuthCallback();
        console.log('OAuth callback successful:', result);
        
        // Get user and navigate to dashboard
        const user = authService.getStoredUser();
        console.log('Stored user:', user);
        
        const userRole = user?.role || 'citizen';
        console.log('Redirecting to dashboard:', `/dashboard/${userRole}`);
        
        // Redirect to user's role-based dashboard
        navigate(`/dashboard/${userRole}`, { replace: true });
      } catch (err) {
        console.error('OAuth callback error:', err);
        setError(err.error || 'Authentication failed');
        
        // Redirect back to login after 3 seconds
        setTimeout(() => navigate('/login', { replace: true }), 3000);
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="mb-6 flex justify-center">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-primary rounded-full blur-xl opacity-75"></div>
            <div className="relative w-20 h-20 bg-gradient-primary rounded-full flex items-center justify-center">
              {error ? (
                <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="animate-spin h-10 w-10 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              )}
            </div>
          </div>
        </div>
        <h2 className="text-2xl font-bold text-dark-900 mb-2">
          {error ? 'Authentication Failed' : 'Completing Sign In'}
        </h2>
        <p className="text-dark-600">
          {error ? error : 'We\'re verifying your authentication. Please wait...'}
        </p>
        {error && (
          <p className="text-sm text-dark-500 mt-4">Redirecting back to login...</p>
        )}
      </div>
    </div>
  );
}
