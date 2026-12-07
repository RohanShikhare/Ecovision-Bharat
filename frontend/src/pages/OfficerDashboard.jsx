import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  MapPin,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ReportDetailsModal } from '../components/ReportDetailsModal';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  FormField,
  InfoRow,
  Modal,
  PageHeader,
  SegmentedTabs,
  Select,
  SeverityBadge,
  Skeleton,
  StatCard,
  StatusBadge,
  Textarea,
  useToast,
} from '../components/ui';
import { enrichReportsWithAddress, formatPercent, getMlStat } from '../lib/reportUtils';
import { officerService } from '../services/officerService';

function formatReportRef(id) {
  const raw = String(id || '').trim();
  if (!raw) return 'Report';
  const parts = raw.split('-').filter(Boolean);
  if (parts[0] === 'rep' && parts.length >= 2) {
    return `${parts[0]}-${parts[1]}`;
  }
  return parts[0] || raw.slice(0, 8);
}

function clampPct(value, assumeUnitScale = false) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return 0;
  const num = Number(value);
  const pct = assumeUnitScale && num <= 1 ? num * 100 : num;
  return Math.max(0, Math.min(100, pct));
}

function OfficerDashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-edge space-y-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <Skeleton className="h-12 w-full" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    </div>
  );
}

export function OfficerDashboard() {
  const [stats, setStats] = useState({
    totalReports: 0,
    pendingReports: 0,
    verifiedReports: 0,
    inProgressReports: 0,
    resolvedReports: 0,
    highPriorityReports: 0,
    weeklyResolved: 0,
  });

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('pending');
  const [sortBy, setSortBy] = useState('severity');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modals & action states
  const [selectedReport, setSelectedReport] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const [reviewModal, setReviewModal] = useState({ open: false, report: null, mode: 'verify' });
  const [reviewComments, setReviewComments] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [resolveModalReport, setResolveModalReport] = useState(null);
  const [resolveComments, setResolveComments] = useState('');
  const [submittingResolve, setSubmittingResolve] = useState(false);

  const [workers, setWorkers] = useState([]);
  const [selectedWorkerByReport, setSelectedWorkerByReport] = useState({});
  const [actionLoadingByReport, setActionLoadingByReport] = useState({});
  const { toast } = useToast();

  const refreshDashboard = useCallback(async () => {
    const [statsData, reportsData] = await Promise.all([
      officerService.getDashboardStats(),
      officerService.getAllReports(),
    ]);
    const enriched = await enrichReportsWithAddress(reportsData);
    setStats(statsData);
    setReports(enriched);
  }, []);

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      try {
        setLoading(true);
        setError('');
        const [statsData, reportsData, workersData] = await Promise.all([
          officerService.getDashboardStats(),
          officerService.getAllReports(),
          officerService.getWorkers(),
        ]);
        const enriched = await enrichReportsWithAddress(reportsData);
        if (!active) return;
        setStats(statsData);
        setReports(enriched);
        setWorkers(workersData);
      } catch (err) {
        if (!active) return;
        setError(err?.error || 'Failed to load officer dashboard');
        console.error('Dashboard error:', err);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const filteredReports = useMemo(() => {
    const list =
      filter === 'all' ? reports : reports.filter((r) => r.status === filter);
    const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };

    return [...list].sort((a, b) => {
      let aVal = 0;
      let bVal = 0;
      if (sortBy === 'severity') {
        aVal = severityOrder[a.ml_severity] || 0;
        bVal = severityOrder[b.ml_severity] || 0;
      } else if (sortBy === 'score') {
        aVal = a.scene_litter_score || 0;
        bVal = b.scene_litter_score || 0;
      } else if (sortBy === 'trash_count') {
        aVal = a.trash_count || 0;
        bVal = b.trash_count || 0;
      } else {
        aVal = new Date(a.created_at).getTime() || 0;
        bVal = new Date(b.created_at).getTime() || 0;
      }
      return sortOrder === 'desc' ? bVal - aVal : aVal - bVal;
    });
  }, [reports, filter, sortBy, sortOrder]);

  const filterTabs = useMemo(
    () => [
      { value: 'all', label: 'All', count: reports.length },
      {
        value: 'pending',
        label: 'Pending',
        count: reports.filter((r) => r.status === 'pending').length,
      },
      {
        value: 'verified',
        label: 'Verified',
        count: reports.filter((r) => r.status === 'verified').length,
      },
      {
        value: 'in_progress',
        label: 'In progress',
        count: reports.filter((r) => r.status === 'in_progress').length,
      },
      {
        value: 'resolved',
        label: 'Resolved',
        count: reports.filter((r) => r.status === 'resolved').length,
      },
    ],
    [reports]
  );

  const openReviewModal = (report, mode) => {
    setReviewComments(mode === 'reject' ? 'Rejected by officer' : '');
    setReviewModal({ open: true, report, mode });
  };

  const handleReviewSubmit = async (verified) => {
    const target = reviewModal.report;
    if (!target) return;
    try {
      setError('');
      setSubmittingReview(true);
      await officerService.verifyReport(target.id, verified, reviewComments);
      setReviewModal({ open: false, report: null, mode: 'verify' });
      setReviewComments('');
      await refreshDashboard();
      toast({
        title: verified ? 'Report verified' : 'Report rejected',
        description: `Report #${formatReportRef(target.id)} marked as ${verified ? 'verified' : 'rejected'}.`,
        variant: 'success',
      });
    } catch (err) {
      setError(err?.error || 'Verification failed');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAssignWorker = async (reportId) => {
    const workerId = selectedWorkerByReport[reportId];
    if (!workerId) {
      setError('Please select a sanitation worker before assignment.');
      return;
    }
    try {
      setError('');
      setActionLoadingByReport((prev) => ({ ...prev, [reportId]: true }));
      await officerService.assignWorker(reportId, workerId, 'Assigned from officer dashboard');
      await refreshDashboard();
      toast({
        title: 'Worker assigned',
        description: `Sanitation worker assigned to #${formatReportRef(reportId)}.`,
        variant: 'success',
      });
    } catch (err) {
      setError(err?.error || 'Worker assignment failed');
    } finally {
      setActionLoadingByReport((prev) => ({ ...prev, [reportId]: false }));
    }
  };

  const handleConfirmResolve = async () => {
    if (!resolveModalReport) return;
    try {
      setError('');
      setSubmittingResolve(true);
      await officerService.resolveFromWorker(
        resolveModalReport.id,
        resolveComments || 'Resolved after comparing before/after images'
      );
      const resolvedRef = formatReportRef(resolveModalReport.id);
      setResolveModalReport(null);
      setResolveComments('');
      await refreshDashboard();
      toast({
        title: 'Report resolved',
        description: `Report #${resolvedRef} resolved and citizen notified.`,
        variant: 'success',
      });
    } catch (err) {
      setError(err?.error || 'Resolve action failed');
    } finally {
      setSubmittingResolve(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <AppShell>
      {loading ? (
        <OfficerDashboardSkeleton />
      ) : (
        <div className="space-y-6 animate-fade-up">
          <PageHeader
            eyebrow="Ward officer console"
            title="Ward Officer Dashboard"
            subtitle="Review AI-prioritized waste reports, verify complaints, assign sanitation workers, and resolve cleanups."
          />

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#F7BEBA] bg-[#FEE4E2] px-4 py-3 text-sm text-[#B42318]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* 4 KPI StatCards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total reports" value={stats.totalReports} icon={BarChart3} />
            <StatCard label="Pending review" value={stats.pendingReports} icon={Clock} />
            <StatCard label="Verified reports" value={stats.verifiedReports} icon={ShieldCheck} />
            <StatCard label="High priority" value={stats.highPriorityReports} icon={AlertTriangle} />
          </div>

          {/* Filter Tabs + Sort Bar */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <SegmentedTabs
              tabs={filterTabs}
              value={filter}
              onChange={setFilter}
              ariaLabel="Filter officer reports by status"
            />

            <div className="flex flex-wrap items-end gap-2.5">
              <FormField label="Sort by" className="min-w-[170px] flex-1 sm:flex-initial">
                <Select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="severity">Severity</option>
                  <option value="score">Litter score</option>
                  <option value="trash_count">Trash count</option>
                  <option value="date">Date</option>
                </Select>
              </FormField>

              <Button
                type="button"
                variant="secondary"
                onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                aria-label={`Sort order: ${sortOrder === 'desc' ? 'Descending' : 'Ascending'}`}
                className="shrink-0"
              >
                {sortOrder === 'desc' ? (
                  <ArrowDown className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ArrowUp className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{sortOrder === 'desc' ? 'Descending' : 'Ascending'}</span>
              </Button>
            </div>
          </div>

          {/* Reports Grid */}
          {filteredReports.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No reports in this filter"
              description="Try switching to another status tab to review reports."
              action={
                filter !== 'all' ? (
                  <Button variant="secondary" onClick={() => setFilter('all')}>
                    View all reports
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredReports.map((report) => {
                const reportRef = formatReportRef(report.id);
                const fullAddress =
                  report.location_name || report.address || 'Address unavailable';
                const confidencePct = clampPct(report.trash_confidence, true);
                const litterPct = clampPct(report.scene_litter_score, true);
                const hybridRaw = getMlStat(report, 'hybrid_score');
                const hotspotRaw = getMlStat(report, 'hotspot');
                const hybridPct = clampPct(hybridRaw, true);
                const isBusy = Boolean(actionLoadingByReport[report.id]);

                return (
                  <Card key={report.id} className="overflow-hidden flex flex-col">
                    {/* Fixed 4:3 image with readable SeverityBadge overlay */}
                    <div className="relative aspect-[4/3] w-full bg-subtle overflow-hidden border-b border-edge">
                      <img
                        src={report.image_url || report.photo_url || '/placeholder-image.svg'}
                        alt={report.description || 'Waste report'}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = '/placeholder-image.svg';
                        }}
                        className="w-full h-full object-cover"
                      />
                      {report.ml_severity && (
                        <div className="absolute top-3 left-3 shadow-sm rounded-full">
                          <SeverityBadge severity={report.ml_severity} />
                        </div>
                      )}
                    </div>

                    <CardContent className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-3.5">
                        {/* Title/Ref + StatusBadge */}
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-sm font-semibold text-ink tabular-nums">
                            Report #{reportRef}
                          </h2>
                          <StatusBadge status={report.status} />
                        </div>

                        <p className="text-sm text-ink line-clamp-2 leading-relaxed">
                          {report.description}
                        </p>

                        {/* Compact AI Analysis definition list with meter bars */}
                        {report.ml_processed && (
                          <div className="rounded-xl border border-edge bg-paper/70 p-3.5 space-y-2.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-forest">
                              AI analysis
                            </p>
                            <div className="space-y-2 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-muted">Trash count</span>
                                <span className="font-semibold text-ink tabular-nums">
                                  {report.trash_count ?? 0}
                                </span>
                              </div>

                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-muted">Confidence</span>
                                  <span className="font-semibold text-ink tabular-nums">
                                    {confidencePct.toFixed(0)}%
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-edge overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-forest"
                                    style={{ width: `${confidencePct}%` }}
                                  />
                                </div>
                              </div>

                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-muted">Scene litter score</span>
                                  <span className="font-semibold text-ink tabular-nums">
                                    {litterPct.toFixed(0)}%
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-edge overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-leaf"
                                    style={{ width: `${litterPct}%` }}
                                  />
                                </div>
                              </div>

                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-muted">Hotspot / Hybrid</span>
                                  <span className="font-semibold text-ink tabular-nums">
                                    {formatPercent(hotspotRaw)} / {formatPercent(hybridRaw, true)}
                                  </span>
                                </div>
                                {hybridRaw !== null && (
                                  <div className="h-1.5 rounded-full bg-edge overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-forest/80"
                                      style={{ width: `${hybridPct}%` }}
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {report.latest_work_order?.completion_image_url && (
                          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#BBE0C9] bg-[#E1F3E8]/60 px-3 py-2">
                            <span className="text-xs font-semibold text-[#1F633B]">
                              After-cleaning proof uploaded
                            </span>
                            <Badge tone="green">Ready</Badge>
                          </div>
                        )}

                        <div className="space-y-2 pt-1">
                          <InfoRow
                            icon={MapPin}
                            value={<span className="line-clamp-1">{fullAddress}</span>}
                            title={fullAddress}
                          />
                          <InfoRow
                            icon={Calendar}
                            value={
                              <span className="text-xs text-muted tabular-nums">
                                {formatDate(report.created_at)}
                              </span>
                            }
                          />
                        </div>
                      </div>

                      {/* Card Actions */}
                      <div className="space-y-2.5 pt-3 border-t border-edge">
                        {report.status === 'pending' && (
                          <div className="flex flex-col sm:flex-row gap-2">
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              onClick={() => openReviewModal(report, 'verify')}
                              className="flex-1"
                            >
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              <span>Verify</span>
                            </Button>
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              onClick={() => openReviewModal(report, 'reject')}
                              className="flex-1"
                            >
                              <XCircle className="w-4 h-4" aria-hidden="true" />
                              <span>Reject</span>
                            </Button>
                          </div>
                        )}

                        {report.status === 'verified' && (
                          <div className="space-y-2">
                            <FormField label="Assign sanitation worker">
                              <Select
                                value={selectedWorkerByReport[report.id] || ''}
                                onChange={(e) =>
                                  setSelectedWorkerByReport((prev) => ({
                                    ...prev,
                                    [report.id]: e.target.value,
                                  }))
                                }
                              >
                                <option value="">Select worker...</option>
                                {workers.map((worker) => (
                                  <option key={worker.id} value={worker.id}>
                                    {worker.full_name || worker.email}
                                  </option>
                                ))}
                              </Select>
                            </FormField>
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              loading={isBusy}
                              onClick={() => handleAssignWorker(report.id)}
                              className="w-full"
                            >
                              {!isBusy && <UserCheck className="w-4 h-4" aria-hidden="true" />}
                              <span>{isBusy ? 'Assigning...' : 'Assign worker'}</span>
                            </Button>
                          </div>
                        )}

                        {report.status === 'in_progress' &&
                          report.latest_work_order?.completion_image_url && (
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setResolveComments('');
                                setResolveModalReport(report);
                              }}
                              className="w-full"
                            >
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              <span>Compare &amp; resolve</span>
                            </Button>
                          )}

                        {report.status === 'in_progress' &&
                          !report.latest_work_order?.completion_image_url && (
                            <p className="rounded-xl border border-edge bg-subtle px-3 py-2 text-xs font-medium text-muted text-center">
                              Waiting for worker after-cleaning photo
                            </p>
                          )}

                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setSelectedReport(report);
                            setShowDetailsModal(true);
                          }}
                          className="w-full"
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                          <span>View details</span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Verify / Reject Modal */}
      <Modal
        open={reviewModal.open && Boolean(reviewModal.report)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setReviewModal({ open: false, report: null, mode: 'verify' });
            setReviewComments('');
          }
        }}
        title={reviewModal.mode === 'reject' ? 'Reject Report' : 'Verify Report'}
        description={
          reviewModal.report
            ? `Report #${formatReportRef(reviewModal.report.id)} — ${
                reviewModal.mode === 'reject'
                  ? 'Provide a reason for rejecting this complaint.'
                  : 'Review details and confirm verification.'
              }`
            : undefined
        }
      >
        {reviewModal.report && (
          <div className="space-y-4">
            <div className="rounded-xl border border-edge bg-paper/70 p-4 space-y-2">
              <p className="text-sm font-semibold text-ink">{reviewModal.report.description}</p>
              <InfoRow
                icon={MapPin}
                value={reviewModal.report.location_name || reviewModal.report.address || 'N/A'}
              />
            </div>

            <FormField label="Officer notes">
              <Textarea
                value={reviewComments}
                onChange={(e) => setReviewComments(e.target.value)}
                placeholder="Add verification comments or observations..."
                rows={4}
                disabled={submittingReview}
              />
            </FormField>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                disabled={submittingReview}
                onClick={() => {
                  setReviewModal({ open: false, report: null, mode: 'verify' });
                  setReviewComments('');
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                loading={submittingReview && reviewModal.mode === 'reject'}
                disabled={submittingReview}
                onClick={() => handleReviewSubmit(false)}
              >
                <XCircle className="w-4 h-4" aria-hidden="true" />
                <span>Reject</span>
              </Button>
              <Button
                type="button"
                variant="primary"
                loading={submittingReview && reviewModal.mode === 'verify'}
                disabled={submittingReview}
                onClick={() => handleReviewSubmit(true)}
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Approve</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Compare & Resolve Modal */}
      <Modal
        open={Boolean(resolveModalReport)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setResolveModalReport(null);
            setResolveComments('');
          }
        }}
        title="Compare & Resolve Cleanup"
        description={
          resolveModalReport
            ? `Review before and after photos for Report #${formatReportRef(resolveModalReport.id)}.`
            : undefined
        }
        size="lg"
      >
        {resolveModalReport && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted">Before (Citizen report)</p>
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-edge bg-subtle">
                  <img
                    src={
                      resolveModalReport.image_url ||
                      resolveModalReport.photo_url ||
                      '/placeholder-image.svg'
                    }
                    alt="Before cleanup"
                    onError={(e) => {
                      e.currentTarget.src = '/placeholder-image.svg';
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#1F633B]">After (Worker proof)</p>
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#BBE0C9] bg-subtle">
                  <img
                    src={
                      resolveModalReport.latest_work_order?.completion_image_url ||
                      '/placeholder-after.svg'
                    }
                    alt="After cleanup"
                    onError={(e) => {
                      e.currentTarget.src = '/placeholder-after.svg';
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {resolveModalReport.latest_work_order?.completion_notes && (
              <div className="rounded-xl border border-edge bg-paper/70 p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Worker completion notes
                </p>
                <p className="text-sm text-ink">
                  {resolveModalReport.latest_work_order.completion_notes}
                </p>
              </div>
            )}

            <FormField label="Resolution comment">
              <Textarea
                value={resolveComments}
                onChange={(e) => setResolveComments(e.target.value)}
                placeholder="Optional officer remarks before closing this report..."
                rows={3}
                disabled={submittingResolve}
              />
            </FormField>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                disabled={submittingResolve}
                onClick={() => {
                  setResolveModalReport(null);
                  setResolveComments('');
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                loading={submittingResolve}
                onClick={handleConfirmResolve}
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{submittingResolve ? 'Resolving...' : 'Confirm & Resolve'}</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Shared ReportDetailsModal */}
      <ReportDetailsModal
        open={showDetailsModal}
        onOpenChange={(nextOpen) => {
          setShowDetailsModal(nextOpen);
          if (!nextOpen) setSelectedReport(null);
        }}
        report={selectedReport}
        footer={
          selectedReport ? (
            <div className="flex flex-wrap justify-end gap-2.5">
              {selectedReport.status === 'pending' && (
                <>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setShowDetailsModal(false);
                      openReviewModal(selectedReport, 'reject');
                    }}
                  >
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Reject</span>
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setShowDetailsModal(false);
                      openReviewModal(selectedReport, 'verify');
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Verify</span>
                  </Button>
                </>
              )}
              {selectedReport.status === 'in_progress' &&
                selectedReport.latest_work_order?.completion_image_url && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setShowDetailsModal(false);
                      setResolveComments('');
                      setResolveModalReport(selectedReport);
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Compare &amp; resolve</span>
                  </Button>
                )}
            </div>
          ) : null
        }
      />
    </AppShell>
  );
}
