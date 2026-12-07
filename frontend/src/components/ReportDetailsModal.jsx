import { Calendar, CheckCircle2, MapPin } from 'lucide-react';
import { InfoRow, Modal, SeverityBadge, StatusBadge } from './ui';
import { formatPercent, getMlStat } from '../lib/reportUtils';

function formatModalDate(dateString) {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ReportDetailsModal({ open, onOpenChange, report, footer = null }) {
  return (
    <Modal
      open={open && Boolean(report)}
      onOpenChange={onOpenChange}
      title="Report Details"
      description={report ? `Submitted ${formatModalDate(report.created_at)}` : undefined}
      size="lg"
    >
      {report && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={report.status} />
            {report.ml_processed && <SeverityBadge severity={report.ml_severity} />}
          </div>

          {report.latest_work_order?.completion_image_url ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                Before &amp; after comparison
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted">Before (Reported)</p>
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-edge bg-subtle">
                    <img
                      src={report.image_url || report.photo_url || '/placeholder-image.svg'}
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
                    After ({report.status === 'resolved' ? 'Resolved' : 'Worker proof'})
                  </p>
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#BBE0C9] bg-subtle">
                    <img
                      src={report.latest_work_order.completion_image_url}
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
                src={report.image_url || report.photo_url || '/placeholder-image.svg'}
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
            <p className="text-sm text-ink leading-relaxed">{report.description}</p>
          </div>

          <div className="rounded-xl border border-edge bg-paper/60 p-4 space-y-2.5">
            <InfoRow
              icon={MapPin}
              label="Location"
              value={report.location_name || report.address || 'N/A'}
            />
            <InfoRow
              icon={Calendar}
              label="Submitted"
              value={formatModalDate(report.created_at)}
            />
            {report.resolved_at && (
              <InfoRow
                icon={CheckCircle2}
                label="Resolved"
                value={formatModalDate(report.resolved_at)}
              />
            )}
          </div>

          {report.latest_work_order && (
            <div className="rounded-xl border border-edge bg-paper/60 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Latest work order
                </p>
                <StatusBadge status={report.latest_work_order.status} />
              </div>
              {report.latest_work_order.completion_notes && (
                <p className="text-sm text-ink">{report.latest_work_order.completion_notes}</p>
              )}
              {report.latest_work_order.completed_at && (
                <p className="text-xs text-muted tabular-nums">
                  Completed: {formatModalDate(report.latest_work_order.completed_at)}
                </p>
              )}
            </div>
          )}

          {report.ml_processed && (
            <div className="rounded-xl border border-edge bg-forest-tint/40 p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                AI Detection Summary
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-sm">
                <div className="rounded-lg bg-white border border-edge p-3">
                  <p className="text-xs text-muted">Detected Objects</p>
                  <p className="font-semibold text-ink tabular-nums mt-0.5">
                    {report.trash_count ?? 0}
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-edge p-3">
                  <p className="text-xs text-muted">Litter Score</p>
                  <p className="font-semibold text-ink tabular-nums mt-0.5">
                    {formatPercent(report.scene_litter_score, true)}
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-edge p-3">
                  <p className="text-xs text-muted">Confidence</p>
                  <p className="font-semibold text-ink tabular-nums mt-0.5">
                    {formatPercent(report.trash_confidence, true)}
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-edge p-3">
                  <p className="text-xs text-muted">Hotspot</p>
                  <p className="font-semibold text-ink tabular-nums mt-0.5">
                    {formatPercent(getMlStat(report, 'hotspot'))}
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-edge p-3">
                  <p className="text-xs text-muted">Hybrid Score</p>
                  <p className="font-semibold text-ink tabular-nums mt-0.5">
                    {formatPercent(getMlStat(report, 'hybrid_score'), true)}
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-edge p-3">
                  <p className="text-xs text-muted">Coverage</p>
                  <p className="font-semibold text-ink tabular-nums mt-0.5">
                    {formatPercent(getMlStat(report, 'coverage'))}
                  </p>
                </div>
              </div>
            </div>
          )}

          {footer && <div className="pt-2 border-t border-edge">{footer}</div>}
        </div>
      )}
    </Modal>
  );
}
