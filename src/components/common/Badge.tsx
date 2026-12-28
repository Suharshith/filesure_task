import type { ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitMerge,
  HelpCircle,
  XCircle,
} from 'lucide-react';

type BadgeTone = 'neutral' | 'emerald' | 'blue' | 'amber' | 'rose' | 'slate';

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  icon?: ReactNode;
  className?: string;
  title?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  blue: 'bg-blue-50 text-blue-800 border-blue-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
  slate: 'bg-slate-50 text-slate-600 border-slate-200',
};

export function Badge({
  children,
  tone = 'neutral',
  icon,
  className = '',
  title,
}: BadgeProps) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {icon && <span className="shrink-0" aria-hidden="true">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}

/** Accessible company status badge — never relies on color alone. */
export function StatusBadge({ status }: { status: string }) {
  const normalized = status.trim().toLowerCase();

  if (normalized === 'active') {
    return (
      <Badge tone="emerald" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
        {status}
      </Badge>
    );
  }
  if (normalized === 'amalgamated') {
    return (
      <Badge tone="blue" icon={<GitMerge className="h-3.5 w-3.5" />}>
        {status}
      </Badge>
    );
  }
  if (normalized === 'under liquidation') {
    return (
      <Badge tone="amber" icon={<AlertTriangle className="h-3.5 w-3.5" />}>
        {status}
      </Badge>
    );
  }
  if (normalized === 'strike off') {
    return (
      <Badge tone="rose" icon={<XCircle className="h-3.5 w-3.5" />}>
        {status}
      </Badge>
    );
  }

  return (
    <Badge tone="slate" icon={<HelpCircle className="h-3.5 w-3.5" />}>
      {status || 'Not available'}
    </Badge>
  );
}
