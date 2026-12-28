import { Check, Hash, History, Sparkles, Type } from 'lucide-react';
import type { MatchType } from '../../types/company';
import { Badge } from '../common/Badge';

interface MatchIndicatorProps {
  matchType: MatchType;
  label: string;
  explanation?: string;
}

export function MatchIndicator({
  matchType,
  label,
  explanation,
}: MatchIndicatorProps) {
  switch (matchType) {
    case 'exact_cin':
    case 'exact_reg_number':
    case 'partial_identifier':
      return (
        <Badge
          tone="blue"
          icon={<Hash className="h-3 w-3" />}
          title={explanation}
          className="whitespace-normal leading-tight"
        >
          {label}
        </Badge>
      );
    case 'exact_name':
      return (
        <Badge
          tone="emerald"
          icon={<Check className="h-3 w-3" />}
          title={explanation}
          className="whitespace-normal leading-tight"
        >
          {label}
        </Badge>
      );
    case 'exact_old_name':
    case 'prefix_old_name':
    case 'fuzzy_old_name':
    case 'token_old_name':
      return (
        <Badge
          tone="amber"
          icon={<History className="h-3 w-3" />}
          title={explanation}
          className="whitespace-normal leading-tight"
        >
          {label}
        </Badge>
      );
    case 'fuzzy_name':
      return (
        <Badge
          tone="slate"
          icon={<Sparkles className="h-3 w-3" />}
          title={explanation}
          className="whitespace-normal leading-tight"
        >
          {label}
        </Badge>
      );
    case 'prefix_name':
    case 'token_name':
      return (
        <Badge
          tone="neutral"
          icon={<Type className="h-3 w-3" />}
          title={explanation}
          className="whitespace-normal leading-tight"
        >
          {label}
        </Badge>
      );
  }
}
