import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';

export function Dashboard() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const storedUser = authService.getStoredUser();
        setUser(storedUser);
      } catch (error) {
        console.error('Failed to fetch profile:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleLogout = async () => {
    try {
      await authService.logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center">
        <div className="text-center">
          <svg className="animate-spin h-12 w-12 text-primary-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-dark-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50">
      {/* Navigation Header */}
      <div className="bg-white border-b border-dark-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-primary rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M15.898 4.045c-.509-.637-.404-1.852.235-2.437 1.52-1.507 2.529-1.396 2.529-.26 0 .675-.228 1.85-.681 2.546-.45.696-1.287.923-2.083.151zM15.392 10.956h2.006c.841 0 1.486-.564 1.486-1.26 0-.564-.645-1.174-1.486-1.174h-2.006c-.839 0-1.585.609-1.585 1.174 0 .696.746 1.26 1.585 1.26zM14.dim 15.295c-.509.637-.404 1.852.235 2.437 1.52 1.507 2.529 1.396 2.529.26 0-.675-.228-1.85-.681-2.546-.45-.696-1.287-.923-2.083-.151zM6.737 15.295c.509.637.404 1.852-.235 2.437-1.52 1.507-2.529 1.396-2.529.26 0-.675.228-1.85.681-2.546.45-.696 1.287-.923 2.083-.151zM1.564 10.956h2.006c.839 0 1.585-.609 1.585-1.174 0-.696-.746-1.26-1.585-1.26H1.564c-.841 0-1.486.564-1.486 1.26 0 .564.645 1.174 1.486 1.174zM6.737 4.045c.509-.637.404-1.852-.235-2.437-1.52-1.507-2.529-1.396-2.529.26 0 .675.228 1.85.681 2.546.45.696 1.287.923 2.083.151zM10 19c-4.945 0-9-4.055-9-9s4.055-9 9-9 9 4.055 9 9-4.055 9-9 9z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-dark-900">EcoVision Bharat & LiFE</h2>
              <p className="text-xs text-primary-600 font-semibold">Dashboard</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 font-medium rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Welcome Section */}
        <div className="mb-12">
          <div className="bg-gradient-primary rounded-xl p-8 text-white shadow-lg">
            <h1 className="text-4xl font-bold mb-2">Welcome back, {user?.full_name || 'User'}! ✨</h1>
            <p className="text-primary-100">Let's make a difference together in keeping our environment clean.</p>
          </div>
        </div>

        {/* Profile Card and Quick Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Profile Card */}
          <div className="lg:col-span-2 card p-8">
            <div className="flex items-center gap-6 mb-8">
              <div className="w-20 h-20 bg-gradient-primary rounded-full flex items-center justify-center flex-shrink-0">
                <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-dark-900 mb-1">{user?.full_name}</h2>
                <p className="text-dark-600 mb-2">{user?.email}</p>
                <span className="badge-primary">
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 3.062v6.718a3.066 3.066 0 01-3.062 3.062H7.065a3.066 3.066 0 01-3.062-3.062V6.517a3.066 3.066 0 012.812-3.062zm7.58 4.491a1 1 0 10-1.414-1.414L9 9.586 7.707 8.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  {user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Citizen'}
                </span>
              </div>
            </div>

            <div className="border-t border-dark-100 pt-6">
              <h3 className="text-lg font-semibold text-dark-900 mb-4">Account Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-primary-50 rounded-lg">
                  <p className="text-sm text-dark-600 mb-1">Email</p>
                  <p className="font-medium text-dark-900 break-all">{user?.email}</p>
                </div>
                <div className="p-4 bg-accent-50 rounded-lg">
                  <p className="text-sm text-dark-600 mb-1">Account Status</p>
                  <p className="font-medium text-dark-900">
                    <span className="inline-flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      Active
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="space-y-4">
            <div className="card p-6 text-center bg-gradient-to-br from-primary-50 to-primary-100 border-primary-200">
              <svg className="w-8 h-8 text-primary-600 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                <path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.343a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM16.364 15.364a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM11 15a1 1 0 10-2 0v1a1 1 0 102 0v-1zM5.343 15.657a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1-1V8a1 1 0 012 0v1a1 1 0 01-1 1zM5.343 5.343a1 1 0 001.414-1.414L6.05 3.222a1 1 0 10-1.414 1.414l.707.707z" />
              </svg>
              <h3 className="text-sm font-semibold text-dark-900">Getting Started</h3>
            </div>

            <div className="card p-6 text-center bg-gradient-to-br from-accent-50 to-accent-100 border-accent-200">
              <svg className="w-8 h-8 text-accent-600 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 3.062v6.718a3.066 3.066 0 01-3.062 3.062H7.065a3.066 3.066 0 01-3.062-3.062V6.517a3.066 3.066 0 012.812-3.062zm7.58 4.491a1 1 0 10-1.414-1.414L9 9.586 7.707 8.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <h3 className="text-sm font-semibold text-dark-900">Reports</h3>
            </div>
          </div>
        </div>

        {/* Next Steps */}
        <div className="card p-8">
          <h3 className="text-2xl font-bold text-dark-900 mb-6">What's Next?</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: '📸',
                title: 'Report Waste',
                desc: 'Upload photos of waste areas in your locality',
              },
              {
                icon: '📊',
                title: 'Track Progress',
                desc: 'Monitor cleanliness scores and improvements',
              },
              {
                icon: '🏆',
                title: 'Earn Credits',
                desc: 'Contribute and earn rewards for your efforts',
              },
            ].map((item, idx) => (
              <div key={idx} className="p-6 bg-dark-50 rounded-lg border border-dark-100 hover:border-primary-300 transition-colors hover:bg-primary-50">
                <div className="text-4xl mb-3">{item.icon}</div>
                <h4 className="font-semibold text-dark-900 mb-2">{item.title}</h4>
                <p className="text-sm text-dark-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
