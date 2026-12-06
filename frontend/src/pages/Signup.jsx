import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/authService';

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

  const handleGoogleSignup = async () => {
    setError('');
    setLoading(true);
    try {
      await authService.loginWithGoogle();
      // Supabase will redirect to callback URL automatically
    } catch (err) {
      setError(err.error || 'Google signup failed');
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="mb-6 flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-primary rounded-full blur-xl opacity-75"></div>
              <div className="relative w-20 h-20 bg-gradient-primary rounded-full flex items-center justify-center">
                <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>
          <h2 className="text-2xl font-bold text-dark-900 mb-2">Account Created!</h2>
          <p className="text-dark-600 mb-6">
            Check your email to confirm your account. Redirecting to login in a moment...
          </p>
          <div className="inline-block">
            <svg className="animate-spin h-5 w-5 text-primary-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center px-4 py-12">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-100 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent-100 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
      </div>

      <div className="relative w-full max-w-md">
        {/* Card */}
        <div className="card bg-white shadow-lg">
          {/* Header */}
          <div className="px-8 pt-8 pb-6 border-b border-dark-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-primary rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M12 2a1 1 0 110 2 1 1 0 010-2zM9 5a2 2 0 11-4 0 2 2 0 014 0zm12 0a2 2 0 11-4 0 2 2 0 014 0zM9 15a2 2 0 11-4 0 2 2 0 014 0zm7-1a1 1 0 100 2 1 1 0 000-2zm-1-7a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-dark-900">Join Us</h1>
                <p className="text-sm text-dark-500">Create your account</p>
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
              {/* Full Name Field */}
              <div>
                <label className="label-text">Full Name</label>
                <input
                  type="text"
                  placeholder="Your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  disabled={loading}
                  className="input-field"
                />
              </div>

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
                  placeholder="Min. 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  required
                  disabled={loading}
                  className="input-field"
                />
                <p className="text-xs text-dark-500 mt-2">Use at least 8 characters with a mix of letters and numbers</p>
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
                    Creating account...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m0 0h6m-6-6h6m0 0h6m-6 6h6" />
                    </svg>
                    Create Account
                  </>
                )}
              </button>

              {/* Google Signup - Disabled for now */}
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
                onClick={handleGoogleSignup}
                disabled={loading}
                className="w-full px-4 py-3 border-2 border-dark-200 text-dark-700 font-semibold rounded-lg hover:border-primary-400 hover:bg-primary-50 transition-all duration-200 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#EA4335" d="M10.533 6.064c.607-.609 1.591-1.064 2.925-1.064 1.807 0 3.383.836 4.377 2.164l3.259-3.202C18.369 1.633 15.626 0 12.458 0 8.933 0 5.864 1.938 4.327 4.848l3.206 2.216z"/>
                  <path fill="#34A853" d="M4.327 4.848C3.201 7.087 2.5 9.632 2.5 12.386 2.5 15.14 3.201 17.685 4.327 19.924l3.206-2.216c-.713-1.319-1.12-2.87-1.12-4.322s.407-3.003 1.12-4.322l-3.206-2.216z"/>
                  <path fill="#FBBC04" d="M12.458 24c3.168 0 5.911-1.054 7.917-3.074l-3.206-2.216c-.944.878-2.355 1.507-4.711 1.507-2.334 0-4.318-.455-5.925-1.064l-3.206 2.216C5.864 22.062 8.933 24 12.458 24z"/>
                  <path fill="#4285F4" d="M24 12.386c0-.943-.067-1.844-.165-2.717H12.458v5.234h6.801c-.292 1.508-1.32 2.78-2.82 3.616l3.206 2.216c2.002-1.853 3.355-4.572 3.355-7.349z"/>
                </svg>
                Sign up with Google
              </button>
              */}
            </form>
          </div>

          {/* Footer */}
          <div className="px-8 py-6 bg-primary-50 border-t border-primary-100 rounded-b-xl">
            <p className="text-sm text-dark-600 text-center">
              Already have an account?{' '}
              <Link to="/login" className="text-primary-600 font-semibold hover:text-primary-700 transition-colors">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
