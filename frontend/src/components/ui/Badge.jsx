import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  ShieldCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import { cn } from '../../lib/utils';

const TONE_CLASSES = {
  neutral: 'bg-[#EAE8E0] text-[#4A5550] border-[#D5D2C7]',
  forest: 'bg-forest-tint text-forest border-forest/20',
  amber: 'bg-[#FBF0CF] text-[#7A4F00] border-[#EBD594]',
  blue: 'bg-[#E3EEFA] text-[#1D5FA8] border-[#C2DAF4]',
  indigo: 'bg-[#E8EAFC] text-[#4338CA] border-[#C8CEF8]',
  green: 'bg-[#E1F3E8] text-[#1F633B] border-[#BBE0C9]',
  orange: 'bg-[#FDE8DA] text-[#9F3A0E] border-[#F6C8AA]',
  red: 'bg-[#FEE4E2] text-[#B42318] border-[#F7BEBA]',
};

const STATUS_MAP = {
  pending: { label: 'Pending', tone: 'amber', Icon: Clock },
  verified: { label: 'Verified', tone: 'blue', Icon: ShieldCheck },
  in_progress: { label: 'In Progress', tone: 'indigo', Icon: Wrench },
  resolved: { label: 'Resolved', tone: 'green', Icon: CheckCircle2 },
  rejected: { label: 'Rejected', tone: 'neutral', Icon: XCircle },
  assigned: { label: 'Assigned', tone: 'blue', Icon: ShieldCheck },
  completed: { label: 'Completed', tone: 'green', Icon: CheckCircle2 },
  cancelled: { label: 'Cancelled', tone: 'red', Icon: XCircle },
};

const SEVERITY_MAP = {
  critical: { label: 'Critical', tone: 'red', Icon: AlertCircle },
  high: { label: 'High', tone: 'orange', Icon: AlertTriangle },
  medium: { label: 'Medium', tone: 'amber', Icon: AlertTriangle },
  low: { label: 'Low', tone: 'green', Icon: CheckCircle2 },
  unknown: { label: 'Unknown', tone: 'neutral', Icon: HelpCircle },
};

export function Badge({ tone = 'neutral', className, children, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap',
        TONE_CLASSES[tone] || TONE_CLASSES.neutral,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }) {
  const entry = STATUS_MAP[status] || STATUS_MAP.pending;
  const Icon = entry.Icon;
  return (
    <Badge tone={entry.tone} className={className}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{entry.label}</span>
    </Badge>
  );
}

export function SeverityBadge({ severity, className }) {
  const entry = SEVERITY_MAP[severity] || SEVERITY_MAP.unknown;
  const Icon = entry.Icon;
  return (
    <Badge tone={entry.tone} className={className}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{entry.label}</span>
    </Badge>
  );
}
