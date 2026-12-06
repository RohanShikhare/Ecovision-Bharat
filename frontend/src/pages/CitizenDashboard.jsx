import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  MapPin,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Trophy,
  User,
  Wrench,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  InfoRow,
  PageHeader,
  ScoreRing,
  SegmentedTabs,
  Skeleton,
  StatCard,
} from '../components/ui';
import { authService } from '../services/authService';
import { reportService } from '../services/reportService';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Report Waste',
    description: 'Take a photo and submit details about waste you see',
    icon: Camera,
  },
  {
    step: '02',
    title: 'Submit Location',
    description: 'Mark the exact location using GPS or manual address',
    icon: MapPin,
  },
  {
    step: '03',
    title: 'Track Progress',
    description: 'Monitor verification and action taken on your report',
    icon: Clock,
  },
  {
    step: '04',
    title: 'Earn Credits',
    description: 'Get rewarded with points for your contribution',
    icon: Award,
  },
];

const NOTIFICATION_ICON_MAP = {
  resolved: CheckCircle2,
  worker_update: Wrench,
  status_update: ShieldCheck,
  assignment: Wrench,
};

function formatRelativeTime(isoDate) {
  if (!isoDate) return null;
  const timestamp = new Date(isoDate).getTime();
  if (Number.isNaN(timestamp)) return null;
  const diffSeconds = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(isoDate).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function CitizenDashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-edge">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-11 w-36" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-36 w-full" />
      </div>
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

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
  const [error, setError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawTab = searchParams.get('tab');
  const activeTab = rawTab === 'score' || rawTab === 'profile' ? rawTab : 'overview';

  const handleTabChange = (nextTab) => {
    if (nextTab === 'overview') {
      setSearchParams({});
    } else {
      setSearchParams({ tab: nextTab });
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError('');

        const storedUser = authService.getStoredUser();
        setUser(storedUser);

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
      } catch (err) {
        console.error('Error loading dashboard:', err);
        setError(err?.error || 'Unable to load your dashboard metrics right now.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const displayName = user?.full_name || user?.name || 'Citizen';
  const firstName = displayName.trim().split(/\s+/)[0] || 'Citizen';
  const netImpact = stats.pointsFromResolved - stats.pointsLostFromRejected;

  const tabItems = [
    { value: 'overview', label: 'Overview' },
    { value: 'score', label: 'Score & Badge' },
    { value: 'profile', label: 'Profile' },
  ];

  const renderScoringRules = () => (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle>Scoring System</CardTitle>
            <p className="text-xs text-muted mt-1">
              Swachhta Score and LiFE Index are weighted citizen impact indicators ({stats.scoringModelVersion}).
            </p>
          </div>
          <Badge tone="forest" className="self-start sm:self-auto">Points Ledger</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#BBE0C9] bg-[#E1F3E8]/50 p-4 flex items-start gap-3">
            <span className="w-9 h-9 rounded-lg bg-[#E1F3E8] text-[#1F633B] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1F633B]">
                Reward Rule
              </p>
              <p className="font-serif text-[28px] leading-[1.1] tracking-[-0.01em] tabular-nums text-ink mt-1">
                +{stats.scoreRules.resolvedReward} points
              </p>
              <p className="text-xs text-muted mt-1">
                For each report that gets resolved as valid.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#F7BEBA] bg-[#FEE4E2]/50 p-4 flex items-start gap-3">
            <span className="w-9 h-9 rounded-lg bg-[#FEE4E2] text-[#B42318] flex items-center justify-center shrink-0">
              <TrendingDown className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B42318]">
                Penalty Rule
              </p>
              <p className="font-serif text-[28px] leading-[1.1] tracking-[-0.01em] tabular-nums text-ink mt-1">
                -{stats.scoreRules.rejectedPenalty} points
              </p>
              <p className="text-xs text-muted mt-1">
                For each report rejected as invalid or fake.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-edge bg-paper/60 p-4">
            <p className="text-xs text-muted">Resolved Reports</p>
            <p className="font-serif text-[28px] leading-[1.1] tracking-[-0.01em] tabular-nums text-ink mt-1">
              {stats.resolvedReports}
            </p>
          </div>
          <div className="rounded-xl border border-edge bg-paper/60 p-4">
            <p className="text-xs text-muted">Rejected Reports</p>
            <p className="font-serif text-[28px] leading-[1.1] tracking-[-0.01em] tabular-nums text-ink mt-1">
              {stats.rejectedReports}
            </p>
          </div>
          <div className="rounded-xl border border-edge bg-paper/60 p-4">
            <p className="text-xs text-muted">Net Score Impact</p>
            <p className="font-serif text-[28px] leading-[1.1] tracking-[-0.01em] tabular-nums text-ink mt-1">
              {netImpact >= 0 ? `+${netImpact}` : netImpact}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <AppShell>
      {loading ? (
        <CitizenDashboardSkeleton />
      ) : (
        <div className="space-y-6 animate-fade-up">
          <PageHeader
            eyebrow="Citizen workspace"
            title={`Welcome, ${firstName}`}
            subtitle="Report local waste, monitor verification progress, and track your civic impact."
            actions={
              <Button variant="primary" onClick={() => navigate('/submit-report')}>
                <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                <span>Report waste</span>
              </Button>
            }
          />

          <div className="flex items-center justify-between gap-4">
            <SegmentedTabs
              tabs={tabItems}
              value={activeTab}
              onChange={handleTabChange}
              ariaLabel="Citizen workspace sections"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#F7BEBA] bg-[#FEE4E2] px-4 py-3 text-sm text-[#B42318]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 4 KPI StatCards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  label="Reports submitted"
                  value={stats.totalReports}
                  icon={Camera}
                />
                <StatCard
                  label="Verified reports"
                  value={stats.verifiedReports}
                  icon={ShieldCheck}
                />
                <StatCard
                  label="Points"
                  value={stats.totalScore}
                  icon={Award}
                />
                <StatCard
                  label="Rank"
                  value={stats.rank}
                  icon={Trophy}
                />
              </div>

              {/* 2 ScoreRing Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ScoreRing
                  value={stats.swaachtScore}
                  label="Swachhta Score"
                  description="Weighted cleanliness impact across resolution, verification, validity, and AI litter severity."
                />
                <ScoreRing
                  value={stats.lifeIndexScore}
                  label="LiFE Index"
                  description="Sustainable civic participation index combining cleanup outcomes and reporting activity."
                />
              </div>

              {/* Quick Actions */}
              <section aria-labelledby="quick-actions-heading" className="space-y-3">
                <h2 id="quick-actions-heading" className="text-lg font-semibold text-ink">
                  Quick actions
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => navigate('/submit-report')}
                    className="group text-left rounded-2xl border border-edge bg-white p-5 shadow-soft hover:border-forest/40 hover:bg-subtle/40 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span className="w-10 h-10 rounded-xl bg-forest-tint text-forest flex items-center justify-center shrink-0">
                          <FilePlus2 className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-ink">Submit report</h3>
                          <p className="text-sm text-muted mt-1">
                            Upload photos and location of waste you found
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className="w-4 h-4 text-muted group-hover:text-forest shrink-0 mt-1 transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/reports-list')}
                    className="group text-left rounded-2xl border border-edge bg-white p-5 shadow-soft hover:border-forest/40 hover:bg-subtle/40 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span className="w-10 h-10 rounded-xl bg-forest-tint text-forest flex items-center justify-center shrink-0">
                          <ClipboardList className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-ink">My reports</h3>
                          <p className="text-sm text-muted mt-1">
                            Check status of your submitted reports and feedback
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className="w-4 h-4 text-muted group-hover:text-forest shrink-0 mt-1 transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </div>
              </section>

              {/* How It Works (Horizontal 4-step stepper on desktop, vertical on mobile) */}
              <Card>
                <CardHeader>
                  <CardTitle>How it works</CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="grid grid-cols-1 md:grid-cols-4 gap-5">
                    {HOW_IT_WORKS_STEPS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li
                          key={item.step}
                          className="relative flex md:flex-col items-start gap-3.5 md:gap-3 rounded-xl bg-paper/70 border border-edge p-4"
                        >
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="w-9 h-9 rounded-xl bg-forest text-paper flex items-center justify-center">
                              <Icon className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <span className="text-xs font-semibold text-muted tabular-nums">
                              Step {item.step}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                            <p className="text-xs text-muted mt-1 leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </CardContent>
              </Card>

              {/* Recent Updates */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <CardTitle>Recent updates</CardTitle>
                    {notifications.length > 0 && (
                      <Badge tone="neutral">{notifications.length} recent</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {notifications.length === 0 ? (
                    <EmptyState
                      icon={Bell}
                      title="No updates yet"
                      description="Notifications will appear here when your waste reports are verified, assigned, or resolved."
                    />
                  ) : (
                    <ul className="divide-y divide-edge">
                      {notifications.map((notice) => {
                        const NoticeIcon = NOTIFICATION_ICON_MAP[notice.type] || Bell;
                        const relTime = formatRelativeTime(notice.created_at);
                        return (
                          <li
                            key={notice.id}
                            className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3"
                          >
                            <span className="w-9 h-9 rounded-xl bg-forest-tint text-forest flex items-center justify-center shrink-0 mt-0.5">
                              <NoticeIcon className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p className="text-sm font-semibold text-ink">{notice.title}</p>
                                {relTime && (
                                  <span className="text-xs text-muted tabular-nums shrink-0">
                                    {relTime}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-muted mt-0.5 leading-relaxed">
                                {notice.message}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </CardContent>
              </Card>

              {renderScoringRules()}
            </div>
          )}

          {activeTab === 'score' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ScoreRing
                  value={stats.swaachtScore}
                  label="Swachhta Score"
                  description="Weighted cleanliness impact across resolution, verification, validity, and AI litter severity."
                />
                <ScoreRing
                  value={stats.lifeIndexScore}
                  label="LiFE Index"
                  description="Sustainable civic participation index combining cleanup outcomes and reporting activity."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard label="Points" value={stats.totalScore} icon={Award} />
                <StatCard label="Leaderboard rank" value={stats.rank} icon={Trophy} />
              </div>

              {renderScoringRules()}
            </div>
          )}

          {activeTab === 'profile' && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle>Citizen profile</CardTitle>
                    <p className="text-xs text-muted mt-1">
                      Account details associated with your current session.
                    </p>
                  </div>
                  <Badge tone="forest">Read-only</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <InfoRow icon={User} label="Full name" value={displayName} />
                <InfoRow
                  icon={ClipboardList}
                  label="Email"
                  value={user?.email || stats.email || 'Not available'}
                />
                <InfoRow
                  icon={ShieldCheck}
                  label="Role"
                  value={(user?.role || stats.role || 'citizen').replace('_', ' ')}
                />
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </AppShell>
  );
}
