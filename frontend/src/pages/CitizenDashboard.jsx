import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { reportService } from '../services/reportService';
import { Sidebar } from '../components/Sidebar';

export function CitizenDashboard() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    totalReports: 0,
    verifiedReports: 0,
    resolvedReports: 0,
    rejectedReports: 0,
    pointsFromResolved: 0,
    pointsLostFromRejected: 0,
    totalScore: 0,
    swaachtScore: 0,
    lifeIndexScore: 0,
    scoringModelVersion: 'v1.0-proxy-weighted',
    rank: '#--',
    scoreRules: {
      resolvedReward: 15,
      rejectedPenalty: 5,
    },
  });
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const navigate = useNavigate();

  const formatScore = (value) => `${Number(value || 0).toFixed(1)}/100`;

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Fetch user info
        const storedUser = authService.getStoredUser();
        setUser(storedUser);

        // Fetch statistics
        const statsData = await reportService.getUserStats();
        setStats({
          totalReports: statsData.totalReports || 0,
          verifiedReports: statsData.verifiedReports || 0,
          resolvedReports: statsData.resolvedReports || 0,
          rejectedReports: statsData.rejectedReports || 0,
          pointsFromResolved: statsData.pointsFromResolved || 0,
          pointsLostFromRejected: statsData.pointsLostFromRejected || 0,
          totalScore: statsData.totalScore || 0,
          swaachtScore: statsData.swaachtScore || 0,
          lifeIndexScore: statsData.lifeIndexScore || 0,
          scoringModelVersion: statsData.scoringModelVersion || 'v1.0-proxy-weighted',
          rank: statsData.rank || '#--',
          scoreRules: statsData.scoreRules || {
            resolvedReward: 15,
            rejectedPenalty: 5,
          },
        });

        const latestNotifications = await reportService.getNotifications();
        setNotifications(latestNotifications.slice(0, 5));
      } catch (error) {
        console.error('Error loading dashboard:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen dashboard-shell flex items-center justify-center">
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
    <div className="flex">
      <Sidebar />
      <div className="ml-72 flex-1 min-h-screen dashboard-shell">
        <div className="dashboard-content max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
          {/* Welcome Section */}
          <div className="dashboard-hero p-8 md:p-10 relative overflow-hidden">
            <div className="absolute right-0 top-0 h-44 w-44 translate-x-8 -translate-y-8 rounded-full bg-white bg-opacity-10" />
            <div className="relative">
              <p className="text-emerald-100 uppercase tracking-[0.2em] text-xs mb-3">Citizen Command Center</p>
              <h2 className="text-3xl md:text-4xl font-bold mb-2">Welcome, {user?.name || user?.full_name}!</h2>
              <p className="text-emerald-50 max-w-2xl">Help us keep our community clean and green. Report waste and track your impact.</p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="dashboard-panel p-6 md:p-8">
            <h3 className="text-2xl font-bold text-dark-900 mb-5">Quick Statistics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-5">
              {[
                { label: 'Reports Submitted', value: stats.totalReports, icon: '📸', color: 'primary' },
                { label: 'Verified Reports', value: stats.verifiedReports, icon: '✅', color: 'green' },
                { label: 'Your Score', value: stats.totalScore, icon: '⭐', color: 'accent' },
                { label: 'Rank', value: stats.rank, icon: '🏆', color: 'purple' },
                { label: 'Swaacht Score', value: formatScore(stats.swaachtScore), icon: '🧼', color: 'teal' },
                { label: 'LiFE Index', value: formatScore(stats.lifeIndexScore), icon: '🌱', color: 'emerald' },
              ].map((stat, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                  <div className="text-4xl mb-3">{stat.icon}</div>
                  <p className="text-3xl font-bold text-dark-900 mb-1">{stat.value}</p>
                  <p className="text-sm text-dark-600">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Get Started Section */}
          <div className="dashboard-panel p-6 md:p-8">
            <h3 className="text-2xl font-bold text-dark-900 mb-5">Get Started</h3>
            <div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => navigate('/submit-report')}
                  className="p-6 bg-gradient-to-br from-emerald-50 to-cyan-50 border-2 border-emerald-200 rounded-xl hover:border-emerald-400 hover:shadow-lg transition-all hover:scale-[1.02] text-left"
                >
                  <svg className="w-8 h-8 text-primary-600 mb-3" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
                  </svg>
                  <h4 className="font-bold text-dark-900">📋 Submit Report</h4>
                  <p className="text-sm text-dark-600 mt-1">Upload photos and location of waste you found</p>
                </button>

                <button
                  onClick={() => navigate('/reports-list')}
                  className="p-6 bg-gradient-to-br from-sky-50 to-blue-100 border-2 border-blue-200 rounded-xl hover:border-blue-400 hover:shadow-lg transition-all hover:scale-[1.02] text-left"
                >
                  <svg className="w-8 h-8 text-accent-600 mb-3" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                  </svg>
                  <h4 className="font-bold text-dark-900">📊 View Reports</h4>
                  <p className="text-sm text-dark-600 mt-1">Check status of your submitted reports and feedback</p>
                </button>
              </div>
            </div>
          </div>

          {/* How It Works */}
          <div className="dashboard-panel p-6 md:p-8">
            <h3 className="text-2xl font-bold text-dark-900 mb-5">How It Works</h3>
            <div>
              <div className="space-y-4">
                {[
                  { step: '1', title: '📸 Report Waste', desc: 'Take a photo and submit details about waste you see' },
                  { step: '2', title: '📍 Submit Location', desc: 'Mark the exact location using GPS or manual address' },
                  { step: '3', title: '⏳ Track Progress', desc: 'Monitor verification and action taken on your report' },
                  { step: '4', title: '⭐ Earn Credits', desc: 'Get rewarded with points for your contribution' },
                ].map((item, idx) => (
                  <div key={idx} className="flex gap-4 pb-4 border-b border-dark-100 last:border-0">
                    <div className="w-8 h-8 bg-gradient-primary text-white rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0">
                      {item.step}
                    </div>
                    <div>
                      <h4 className="font-semibold text-dark-900">{item.title}</h4>
                      <p className="text-sm text-dark-600">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="dashboard-panel p-6 md:p-8">
            <h3 className="text-2xl font-bold text-dark-900 mb-5">Recent Updates</h3>
            <div className="space-y-3">
              {notifications.length === 0 ? (
                <p className="text-dark-600">No updates yet.</p>
              ) : (
                notifications.map((notice) => (
                  <div key={notice.id} className="p-4 rounded-xl border border-slate-200 bg-white">
                    <p className="font-semibold text-dark-900">{notice.title}</p>
                    <p className="text-sm text-dark-600 mt-1">{notice.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="dashboard-panel p-6 md:p-8">
            <h3 className="text-2xl font-bold text-dark-900 mb-5">Scoring System</h3>
            <p className="text-sm text-dark-600 mb-4">
              Swaacht Score and LiFE Index are weighted citizen impact indicators. Model: {stats.scoringModelVersion}.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                <p className="text-xs uppercase tracking-wider text-emerald-700 font-semibold">Reward Rule</p>
                <p className="text-2xl font-bold text-emerald-800 mt-2">+{stats.scoreRules.resolvedReward} points</p>
                <p className="text-sm text-emerald-700 mt-1">For each report that gets resolved as valid.</p>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50 p-5">
                <p className="text-xs uppercase tracking-wider text-rose-700 font-semibold">Penalty Rule</p>
                <p className="text-2xl font-bold text-rose-800 mt-2">-{stats.scoreRules.rejectedPenalty} points</p>
                <p className="text-sm text-rose-700 mt-1">For each report rejected as invalid/fake.</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">Resolved Reports</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{stats.resolvedReports}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">Rejected Reports</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{stats.rejectedReports}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">Net Score Impact</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {stats.pointsFromResolved - stats.pointsLostFromRejected}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
