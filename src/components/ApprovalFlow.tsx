import { CheckCircle2, XCircle, Clock, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ApprovalStep, ApprovalStatus } from '@shared/types';

export interface ApprovalFlowStep {
  key: 'station' | 'provincial' | 'national';
  title: string;
  description?: string;
  step: ApprovalStep;
  status: 'pending' | 'approved' | 'rejected' | 'current';
}

export interface ApprovalFlowProps {
  status: ApprovalStatus;
  stationApproval: ApprovalStep;
  provincialApproval: ApprovalStep;
  nationalApproval: ApprovalStep;
  className?: string;
}

const stepTitles = [
  { key: 'station' as const, title: '监测站确认', description: '地方监测站数据核实' },
  { key: 'provincial' as const, title: '省水利厅复核', description: '省级主管部门审核' },
  { key: 'national' as const, title: '水利部批准', description: '国家级最终审批' },
];

function getStepStatus(
  status: ApprovalStatus,
  stepKey: 'station' | 'provincial' | 'national'
): 'pending' | 'approved' | 'rejected' | 'current' {
  if (status === 'rejected') return 'rejected';
  if (status === 'approved') return 'approved';

  const order = ['station', 'provincial', 'national'];
  const stepIndex = order.indexOf(stepKey);

  if (status === 'station_pending') {
    if (stepIndex === 0) return 'current';
    return 'pending';
  }
  if (status === 'provincial_pending') {
    if (stepIndex === 0) return 'approved';
    if (stepIndex === 1) return 'current';
    return 'pending';
  }
  if (status === 'national_pending') {
    if (stepIndex <= 1) return 'approved';
    if (stepIndex === 2) return 'current';
    return 'pending';
  }
  return 'pending';
}

export default function ApprovalFlow({
  status,
  stationApproval,
  provincialApproval,
  nationalApproval,
  className,
}: ApprovalFlowProps) {
  const steps: ApprovalFlowStep[] = stepTitles.map((s) => {
    const stepData =
      s.key === 'station'
        ? stationApproval
        : s.key === 'provincial'
        ? provincialApproval
        : nationalApproval;
    return {
      ...s,
      step: stepData,
      status: getStepStatus(status, s.key),
    };
  });

  const statusConfig = {
    pending: {
      icon: Clock,
      iconColor: 'text-dark-500',
      iconBg: 'bg-dark-700',
      lineColor: 'bg-dark-700',
      textColor: 'text-dark-400',
      badgeBg: 'bg-dark-700',
      badgeText: 'text-dark-400',
      label: '待处理',
    },
    current: {
      icon: Clock,
      iconColor: 'text-primary-400',
      iconBg: 'bg-primary-500/20',
      lineColor: 'bg-primary-500',
      textColor: 'text-white',
      badgeBg: 'bg-primary-500/20',
      badgeText: 'text-primary-400',
      label: '审批中',
    },
    approved: {
      icon: CheckCircle2,
      iconColor: 'text-success-500',
      iconBg: 'bg-success-500/20',
      lineColor: 'bg-success-500',
      textColor: 'text-white',
      badgeBg: 'bg-success-500/20',
      badgeText: 'text-success-500',
      label: '已通过',
    },
    rejected: {
      icon: XCircle,
      iconColor: 'text-danger-400',
      iconBg: 'bg-danger-500/20',
      lineColor: 'bg-danger-500',
      textColor: 'text-white',
      badgeBg: 'bg-danger-500/20',
      badgeText: 'text-danger-400',
      label: '已驳回',
    },
  };

  return (
    <div className={cn('w-full', className)}>
      <div className="relative">
        <div className="absolute left-[22px] right-[22px] top-[22px] h-0.5 bg-dark-700" />
        <div
          className="absolute left-[22px] top-[22px] h-0.5 transition-all duration-500"
          style={{
            width: `calc(${(Math.max(0, steps.findIndex((s) => s.status === 'current' || s.status === 'approved' || s.status === 'rejected') === -1 ? 0 : steps.findIndex((s) => s.status === 'current' || s.status === 'approved' || s.status === 'rejected') + (status === 'approved' || status === 'rejected' ? 1 : 0.5))) / 2} * (100% - 44px))`,
            background: status === 'rejected' ? '#E53935' : '#0066CC',
          }}
        />

        <div className="grid grid-cols-3 gap-4 relative">
          {steps.map((step) => {
            const config = statusConfig[step.status];
            const StatusIcon = config.icon;
            const stepData = step.step || ({} as ApprovalStep);

            return (
              <div key={step.key} className="flex flex-col items-center">
                <div
                  className={cn(
                    'relative z-10 w-11 h-11 rounded-full flex items-center justify-center border-2 transition-all duration-300',
                    step.status === 'current' && 'animate-pulse-slow',
                    config.iconBg,
                    step.status === 'approved' || step.status === 'rejected'
                      ? 'border-transparent'
                      : step.status === 'current'
                      ? 'border-primary-500 shadow-glow-primary'
                      : 'border-dark-600'
                  )}
                >
                  <StatusIcon className={cn('w-5 h-5', config.iconColor)} />
                </div>

                <div className="mt-3 text-center">
                  <h4 className={cn('text-sm font-semibold', config.textColor)}>
                    {step.title}
                  </h4>
                  <p className="text-xs text-dark-500 mt-0.5">{step.description}</p>

                  <span
                    className={cn(
                      'inline-block mt-2 px-2 py-0.5 rounded-full text-xs font-medium',
                      config.badgeBg,
                      config.badgeText
                    )}
                  >
                    {config.label}
                  </span>

                  {stepData.approvedBy && (
                    <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-dark-400">
                      <User className="w-3 h-3" />
                      <span>{stepData.approvedBy}</span>
                    </div>
                  )}

                  {stepData.approvedAt && (
                    <p className="text-xs text-dark-500 mt-1">
                      {new Date(stepData.approvedAt).toLocaleString('zh-CN', {
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  )}

                  {stepData.comment && (
                    <p className="text-xs text-dark-400 mt-2 max-w-[200px] mx-auto italic">
                      "{stepData.comment}"
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
