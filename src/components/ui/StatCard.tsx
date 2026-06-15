import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TrendType = 'up' | 'down' | 'stable';

export interface StatCardProps {
  title: string;
  value: string | number;
  trend?: number;
  trendType?: TrendType;
  icon?: React.ComponentType<{ className?: string }>;
  colorVariant?: 'primary' | 'success' | 'warning' | 'danger';
  suffix?: string;
  className?: string;
}

const colorVariants = {
  primary: {
    glow: 'glow-border-primary',
    iconBg: 'from-primary-400 to-primary-600',
    iconShadow: 'shadow-glow-primary',
  },
  success: {
    glow: 'glow-border-success',
    iconBg: 'from-success-500 to-success-600',
    iconShadow: 'shadow-glow-primary',
  },
  warning: {
    glow: 'glow-border-warning',
    iconBg: 'from-warning-500 to-warning-600',
    iconShadow: 'shadow-glow-warning',
  },
  danger: {
    glow: 'glow-border-danger',
    iconBg: 'from-danger-500 to-danger-600',
    iconShadow: 'shadow-glow-danger',
  },
};

const trendColors = {
  up: 'text-success-500',
  down: 'text-danger-500',
  stable: 'text-dark-400',
};

export default function StatCard({
  title,
  value,
  trend,
  trendType = 'stable',
  icon: Icon,
  colorVariant = 'primary',
  suffix,
  className,
}: StatCardProps) {
  const variant = colorVariants[colorVariant];
  const trendColor = trendColors[trendType];

  const TrendIcon = trendType === 'up' ? TrendingUp : trendType === 'down' ? TrendingDown : Minus;

  return (
    <div
      className={cn(
        'glow-border relative overflow-hidden p-5 transition-all duration-300 hover:-translate-y-0.5',
        variant.glow,
        className
      )}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary-500/10 to-transparent rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-sm font-medium text-dark-400 mb-1">{title}</p>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-bold text-dark-100">{value}</span>
              {suffix && <span className="text-sm text-dark-400">{suffix}</span>}
            </div>
          </div>
          {Icon && (
            <div
              className={cn(
                'w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center',
                variant.iconBg,
                variant.iconShadow
              )}
            >
              <Icon className="w-6 h-6 text-white" />
            </div>
          )}
        </div>

        {trend !== undefined && (
          <div className="flex items-center gap-1.5">
            <TrendIcon className={cn('w-4 h-4', trendColor)} />
            <span className={cn('text-sm font-medium', trendColor)}>
              {trendType === 'stable' ? '持平' : `${trend > 0 ? '+' : ''}${trend}%`}
            </span>
            <span className="text-xs text-dark-500">较上月</span>
          </div>
        )}
      </div>
    </div>
  );
}
