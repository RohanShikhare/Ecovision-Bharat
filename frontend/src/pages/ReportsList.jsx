import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Eye,
  FilePlus2,
  MapPin,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  InfoRow,
  Modal,
  PageHeader,
  SegmentedTabs,
  SeverityBadge,
  Skeleton,
  StatusBadge,
} from '../components/ui';
import { enrichReportsWithAddress, formatPercent, getMlStat } from '../lib/reportUtils';
import { reportService } from '../services/reportService';

function ReportsListSkeleton() {
  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-edge space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <Skeleton className="h-12 w-full max-w-xl" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    </div>
  );
}

export function ReportsList() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedReport, setSelectedReport] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchReports = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await reportService.getUserReports();
        const reportsWithAddress = await enrichReportsWithAddress(data);
        setReports(reportsWithAddress);
      } catch (err) {
        setError(err.error || 'Failed to load reports');
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  const filteredReports =
    filter === 'all' ? reports : reports.filter((r) => r.status === filter);

  const filterTabs = [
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
  ];

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <AppShell>
      {loading ? (
        <ReportsListSkeleton />
      ) : (
        <div className="space-y-6 animate-fade-up">
          <PageHeader
            eyebrow="Citizen tracking"
            title="My Waste Reports"
            subtitle="Track all your submitted reports and their verification status."
            actions={
              <Button variant="primary" onClick={() => navigate('/submit-report')}>
                <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                <span>Submit report</span>
              </Button>
            }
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

          <SegmentedTabs
            tabs={filterTabs}
            value={filter}
            onChange={setFilter}
            ariaLabel="Filter waste reports by status"
          />

          {reports.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No reports yet"
              description="Start by submitting your first waste report with a photo and location."
              action={
                <Button variant="primary" onClick={() => navigate('/submit-report')}>
                  <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                  <span>Submit a report</span>
                </Button>
              }
            />
          ) : filteredReports.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No matching reports"
              description={`No ${filter.replace('_', ' ')} reports at the moment.`}
              action={
                <Button variant="secondary" onClick={() => setFilter('all')}>
                  Show all reports
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredReports.map((report) => {
                const fullAddress =
                  report.location_name || report.address || 'Address unavailable';
                return (
                  <Card key={report.id} className="overflow-hidden flex flex-col">
                    {/* Fixed 4:3 Image with lazy loading and ONE status badge */}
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
                      <div className="absolute top-3 right-3">
                        <StatusBadge status={report.status} />
                      </div>
                    </div>

                    <CardContent className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        <p className="text-sm font-semibold text-ink line-clamp-2 leading-snug">
                          {report.description}
                        </p>

                        <div className="space-y-2">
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

                        {report.ml_processed && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <SeverityBadge severity={report.ml_severity} />
                            <Badge tone="neutral" className="tabular-nums">
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              <span>{report.trash_count ?? 0} objects</span>
                            </Badge>
                            <Badge tone="forest" className="tabular-nums">
                              <Sparkles className="w-3 h-3" aria-hidden="true" />
                              <span>{((report.trash_confidence || 0) * 100).toFixed(0)}% conf</span>
                            </Badge>
                          </div>
                        )}
                      </div>

                      <Button
                        type="button"
                        variant="secondary"
                        className="w-full"
                        onClick={() => {
                          setSelectedReport(report);
                          setShowDetailsModal(true);
                        }}
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" />
                        <span>View details</span>
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Accessible Details Modal (Radix Dialog) */}
      <Modal
        open={showDetailsModal && Boolean(selectedReport)}
        onOpenChange={(nextOpen) => {
          setShowDetailsModal(nextOpen);
          if (!nextOpen) {
            setSelectedReport(null);
          }
        }}
        title="Report Details"
        description={selectedReport ? `Submitted ${formatDate(selectedReport.created_at)}` : undefined}
        size="lg"
      >
        {selectedReport && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selectedReport.status} />
              {selectedReport.ml_processed && (
                <SeverityBadge severity={selectedReport.ml_severity} />
              )}
            </div>

            {/* Before & After Comparison when after image exists */}
            {selectedReport.latest_work_order?.completion_image_url ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                  Before &amp; after comparison
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted">Before (Reported)</p>
                    <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-edge bg-subtle">
                      <img
                        src={
                          selectedReport.image_url ||
                          selectedReport.photo_url ||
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
                    <p className="text-xs font-medium text-[#1F633B]">
                      After ({selectedReport.status === 'resolved' ? 'Resolved' : 'Worker proof'})
                    </p>
                    <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#BBE0C9] bg-subtle">
                      <img
                        src={selectedReport.latest_work_order.completion_image_url}
                        alt="After cleanup"
                        onError={(e) => {
                          e.currentTarget.src = '/placeholder-after.svg';
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="aspect-[4/3] max-h-72 w-full overflow-hidden rounded-xl border border-edge bg-subtle">
                <img
                  src={
                    selectedReport.image_url ||
                    selectedReport.photo_url ||
                    '/placeholder-image.svg'
                  }
                  alt="Waste report"
                  onError={(e) => {
                    e.currentTarget.src = '/placeholder-image.svg';
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Description
              </p>
              <p className="text-sm text-ink leading-relaxed">{selectedReport.description}</p>
            </div>

            <div className="rounded-xl border border-edge bg-paper/60 p-4 space-y-2.5">
              <InfoRow
                icon={MapPin}
                label="Location"
                value={selectedReport.location_name || selectedReport.address || 'N/A'}
              />
              <InfoRow
                icon={Calendar}
                label="Submitted"
                value={formatDate(selectedReport.created_at)}
              />
              {selectedReport.resolved_at && (
                <InfoRow
                  icon={CheckCircle2}
                  label="Resolved"
                  value={formatDate(selectedReport.resolved_at)}
                />
              )}
            </div>

            {selectedReport.latest_work_order && (
              <div className="rounded-xl border border-edge bg-paper/60 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Latest work order
                  </p>
                  <StatusBadge status={selectedReport.latest_work_order.status} />
                </div>
                {selectedReport.latest_work_order.completion_notes && (
                  <p className="text-sm text-ink">
                    {selectedReport.latest_work_order.completion_notes}
                  </p>
                )}
                {selectedReport.latest_work_order.completed_at && (
                  <p className="text-xs text-muted tabular-nums">
                    Completed: {formatDate(selectedReport.latest_work_order.completed_at)}
                  </p>
                )}
              </div>
            )}

            {selectedReport.ml_processed && (
              <div className="rounded-xl border border-edge bg-forest-tint/40 p-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                  AI Detection Summary
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-sm">
                  <div className="rounded-lg bg-white border border-edge p-3">
                    <p className="text-xs text-muted">Detected Objects</p>
                    <p className="font-semibold text-ink tabular-nums mt-0.5">
                      {selectedReport.trash_count ?? 0}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white border border-edge p-3">
                    <p className="text-xs text-muted">Litter Score</p>
                    <p className="font-semibold text-ink tabular-nums mt-0.5">
                      {formatPercent(selectedReport.scene_litter_score, true)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white border border-edge p-3">
                    <p className="text-xs text-muted">Confidence</p>
                    <p className="font-semibold text-ink tabular-nums mt-0.5">
                      {formatPercent(selectedReport.trash_confidence, true)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white border border-edge p-3">
                    <p className="text-xs text-muted">Hotspot</p>
                    <p className="font-semibold text-ink tabular-nums mt-0.5">
                      {formatPercent(getMlStat(selectedReport, 'hotspot'))}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white border border-edge p-3">
                    <p className="text-xs text-muted">Hybrid Score</p>
                    <p className="font-semibold text-ink tabular-nums mt-0.5">
                      {formatPercent(getMlStat(selectedReport, 'hybrid_score'), true)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white border border-edge p-3">
                    <p className="text-xs text-muted">Coverage</p>
                    <p className="font-semibold text-ink tabular-nums mt-0.5">
                      {formatPercent(getMlStat(selectedReport, 'coverage'))}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
