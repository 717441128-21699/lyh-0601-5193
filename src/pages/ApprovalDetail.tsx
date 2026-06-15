import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  MapPin,
  User,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Paperclip,
  Download,
  Send,
  MessageSquare,
  History,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { approvalsApi } from '@/services/api';
import ApprovalFlow from '@/components/ApprovalFlow';
import type { Approval, ApprovalType, ApprovalStatus, UserRole, ApprovalStep } from '@shared/types';
import { useAuthStore } from '@/store/authStore';

const typeLabels: Record<ApprovalType, string> = {
  pumping_reduction: '压采方案',
  recharge: '回灌方案',
};

const typeIcons = {
  pumping_reduction: ArrowDownToLine,
  recharge: ArrowUpFromLine,
};

const statusConfig: Record<ApprovalStatus, { label: string; color: string; bg: string }> = {
  station_pending: { label: '监测站待确认', color: 'text-warning-500', bg: 'bg-warning-500/15' },
  provincial_pending: { label: '省厅待复核', color: 'text-primary-400', bg: 'bg-primary-500/15' },
  national_pending: { label: '水利部待批准', color: 'text-primary-400', bg: 'bg-primary-500/15' },
  approved: { label: '已通过', color: 'text-success-500', bg: 'bg-success-500/15' },
  rejected: { label: '已驳回', color: 'text-danger-400', bg: 'bg-danger-500/15' },
};

const roleLabels: Record<UserRole, string> = {
  national: '水利部',
  provincial: '省水利厅',
  municipal: '市水务局',
  station: '监测站',
};

interface TimelineItem {
  id: string;
  title: string;
  time: string;
  user?: string;
  comment?: string;
  status: 'completed' | 'current' | 'pending' | 'rejected';
}

export default function ApprovalDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [approval, setApproval] = useState<(Approval & { proposerName?: string }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await approvalsApi.getApprovalById(id!);
      if (res.success && res.data) {
        setApproval(res.data);
      }
    } catch (error) {
      console.error('获取审批详情失败:', error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchDetail();
    }
  }, [id, fetchDetail]);

  const canApprove = useMemo(() => {
    if (!approval || !user) return false;
    if (['approved', 'rejected'].includes(approval.status)) return false;

    const roleStageMap: Record<string, ApprovalStatus[]> = {
      station: ['station_pending'],
      provincial: ['provincial_pending'],
      national: ['national_pending'],
    };

    return roleStageMap[user.role]?.includes(approval.status) ?? false;
  }, [approval, user]);

  const handleApprove = async () => {
    if (!approval || submitting) return;
    setSubmitting(true);
    try {
      const res = await approvalsApi.approve(approval.id, {
        comment: comment || undefined,
        approvedBy: user?.name,
      });
      if (res.success) {
        fetchDetail();
        setComment('');
      }
    } catch (error) {
      console.error('审批通过失败:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!approval || submitting) return;
    setSubmitting(true);
    try {
      const res = await approvalsApi.reject(approval.id, {
        comment: comment || '审批未通过',
        rejectedBy: user?.name,
      });
      if (res.success) {
        fetchDetail();
        setComment('');
      }
    } catch (error) {
      console.error('审批驳回失败:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const timeline = useMemo<TimelineItem[]>(() => {
    if (!approval) return [];
    const items: TimelineItem[] = [
      {
        id: 'submit',
        title: '方案提交',
        time: approval.createdAt,
        user: approval.proposerName || approval.proposedBy,
        status: 'completed',
        comment: '方案已提交，等待审批',
      },
    ];

    const stages = [
      {
        key: 'station',
        title: '监测站确认',
        step: approval.stationApproval,
        pendingStatus: 'station_pending' as const,
      },
      {
        key: 'provincial',
        title: '省水利厅复核',
        step: approval.provincialApproval,
        pendingStatus: 'provincial_pending' as const,
      },
      {
        key: 'national',
        title: '水利部批准',
        step: approval.nationalApproval,
        pendingStatus: 'national_pending' as const,
      },
    ];

    stages.forEach((stage) => {
      const stepData = (stage.step || {}) as ApprovalStep;
      if (stepData.approvedAt) {
        items.push({
          id: stage.key,
          title: stage.title,
          time: stepData.approvedAt,
          user: stepData.approvedBy,
          comment: stepData.comment,
          status: stepData.approved === false ? 'rejected' : 'completed',
        });
      } else if (approval.status === stage.pendingStatus) {
        items.push({
          id: stage.key,
          title: stage.title,
          time: new Date().toISOString(),
          status: 'current',
          comment: '待处理',
        });
      } else {
        items.push({
          id: stage.key,
          title: stage.title,
          time: '',
          status: 'pending',
        });
      }
    });

    if (approval.status === 'approved') {
      const nationalStep = (approval.nationalApproval || {}) as ApprovalStep;
      items.push({
        id: 'done',
        title: '审批完成',
        time: nationalStep.approvedAt || approval.createdAt,
        user: nationalStep.approvedBy,
        status: 'completed',
        comment: '方案已通过全部审批流程',
      });
    }

    return items;
  }, [approval]);

  const mockAttachments = [
    { name: '方案详细说明.pdf', size: '2.4 MB' },
    { name: '实施区域位置图.jpg', size: '1.8 MB' },
    { name: '效果评估报告.docx', size: '856 KB' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!approval) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-dark-600 mx-auto mb-3" />
          <p className="text-dark-400">审批记录不存在</p>
          <button
            onClick={() => navigate('/approvals')}
            className="mt-4 px-4 py-2 bg-primary-500/20 text-primary-400 rounded-lg text-sm hover:bg-primary-500/30 transition-colors"
          >
            返回列表
          </button>
        </div>
      </div>
    );
  }

  const TypeIcon = typeIcons[approval.type];
  const status = statusConfig[approval.status];

  return (
    <div className="min-h-screen bg-dark-900">
      <div
        className="fixed inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0, 102, 204, 0.2) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 102, 204, 0.2) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
        }}
      />

      <div className="relative z-10">
        <header className="border-b border-dark-700 bg-dark-800/80 backdrop-blur-sm sticky top-0 z-20">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => navigate('/approvals')}
                  className="flex items-center gap-1.5 text-dark-400 hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span className="text-sm">返回列表</span>
                </button>
                <div className="w-px h-5 bg-dark-700" />
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center',
                      approval.type === 'pumping_reduction'
                        ? 'bg-warning-500/15'
                        : 'bg-primary-500/15'
                    )}
                  >
                    <TypeIcon
                      className={cn(
                        'w-5 h-5',
                        approval.type === 'pumping_reduction'
                          ? 'text-warning-500'
                          : 'text-primary-400'
                      )}
                    />
                  </div>
                  <div>
                    <h1 className="text-lg font-bold text-white">{approval.title}</h1>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-dark-700 text-dark-300">
                        {typeLabels[approval.type]}
                      </span>
                      <span className={cn('px-2 py-0.5 rounded text-xs font-medium', status.bg, status.color)}>
                        {status.label}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="p-6">
          <div className="grid grid-cols-5 gap-6">
            <div className="col-span-3 space-y-5">
              <div className="card">
                <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary-400" />
                  方案基本信息
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4 text-dark-400" />
                    </div>
                    <div>
                      <p className="text-xs text-dark-500 mb-0.5">方案标题</p>
                      <p className="text-sm text-white">{approval.title}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center flex-shrink-0">
                      <TypeIcon
                        className={cn(
                          'w-4 h-4',
                          approval.type === 'pumping_reduction'
                            ? 'text-warning-500'
                            : 'text-primary-400'
                        )}
                      />
                    </div>
                    <div>
                      <p className="text-xs text-dark-500 mb-0.5">方案类型</p>
                      <p className="text-sm text-white">{typeLabels[approval.type]}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-4 h-4 text-danger-400" />
                    </div>
                    <div>
                      <p className="text-xs text-dark-500 mb-0.5">关联预警</p>
                      <p className="text-sm text-white">预警区域 #{approval.warningId}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center flex-shrink-0">
                      <User className="w-4 h-4 text-primary-400" />
                    </div>
                    <div>
                      <p className="text-xs text-dark-500 mb-0.5">发起人</p>
                      <p className="text-sm text-white">{approval.proposerName || approval.proposedBy}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 col-span-2">
                    <div className="w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center flex-shrink-0">
                      <Calendar className="w-4 h-4 text-dark-400" />
                    </div>
                    <div>
                      <p className="text-xs text-dark-500 mb-0.5">发起时间</p>
                      <p className="text-sm text-white">
                        {new Date(approval.createdAt).toLocaleString('zh-CN', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card">
                <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary-400" />
                  方案内容
                </h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="p-4 bg-dark-900/60 rounded-lg border border-dark-700/50">
                      <p className="text-xs text-dark-500 mb-1">
                        {approval.type === 'pumping_reduction' ? '压采量' : '回灌量'}
                      </p>
                      <p className="text-2xl font-bold text-white">
                        {approval.type === 'pumping_reduction' ? '12,500' : '8,200'}
                        <span className="text-sm font-normal text-dark-400 ml-1">m³</span>
                      </p>
                    </div>
                    <div className="p-4 bg-dark-900/60 rounded-lg border border-dark-700/50">
                      <p className="text-xs text-dark-500 mb-1">实施范围</p>
                      <p className="text-2xl font-bold text-white">
                        5
                        <span className="text-sm font-normal text-dark-400 ml-1">个区县</span>
                      </p>
                    </div>
                    <div className="p-4 bg-dark-900/60 rounded-lg border border-dark-700/50">
                      <p className="text-xs text-dark-500 mb-1">预期效果</p>
                      <p className="text-2xl font-bold text-success-500">
                        良好
                      </p>
                    </div>
                  </div>
                  <div className="p-4 bg-dark-900/60 rounded-lg border border-dark-700/50">
                    <p className="text-xs text-dark-500 mb-2">详细说明</p>
                    <p className="text-sm text-dark-300 leading-relaxed">{approval.content}</p>
                  </div>
                </div>
              </div>

              <div className="card">
                <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-primary-400" />
                  附件列表
                  <span className="text-xs font-normal text-dark-500">({mockAttachments.length})</span>
                </h2>
                <div className="space-y-2">
                  {mockAttachments.map((att, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 bg-dark-900/60 rounded-lg border border-dark-700/50 hover:border-primary-500/30 transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary-500/10 flex items-center justify-center">
                          <Paperclip className="w-4 h-4 text-primary-400" />
                        </div>
                        <div>
                          <p className="text-sm text-white">{att.name}</p>
                          <p className="text-xs text-dark-500">{att.size}</p>
                        </div>
                      </div>
                      <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dark-700 text-dark-300 text-xs hover:bg-primary-500/20 hover:text-primary-400 transition-colors">
                        <Download className="w-3.5 h-3.5" />
                        下载
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <History className="w-4 h-4 text-primary-400" />
                  审批时间轴
                </h2>
                <div className="relative pl-6">
                  <div className="absolute left-[11px] top-2 bottom-2 w-px bg-dark-700" />
                  {timeline.map((item, idx) => {
                    const isLast = idx === timeline.length - 1;
                    const statusColors = {
                      completed: { dot: 'bg-success-500', ring: 'ring-success-500/30', text: 'text-white' },
                      current: { dot: 'bg-primary-500 animate-pulse', ring: 'ring-primary-500/30', text: 'text-white' },
                      pending: { dot: 'bg-dark-600', ring: 'ring-dark-600/30', text: 'text-dark-500' },
                      rejected: { dot: 'bg-danger-500', ring: 'ring-danger-500/30', text: 'text-white' },
                    };
                    const colors = statusColors[item.status];

                    return (
                      <div key={item.id} className={cn('relative pb-6', isLast && 'pb-0')}>
                        <div
                          className={cn(
                            'absolute -left-[18px] top-1 w-4 h-4 rounded-full ring-4',
                            colors.dot,
                            colors.ring
                          )}
                        />
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h4 className={cn('text-sm font-medium', colors.text)}>{item.title}</h4>
                            {item.comment && (
                              <p className="text-xs text-dark-400 mt-1 italic">"{item.comment}"</p>
                            )}
                            {item.user && (
                              <div className="flex items-center gap-2 mt-2">
                                <div className="w-5 h-5 rounded-full bg-primary-500/20 flex items-center justify-center">
                                  <User className="w-3 h-3 text-primary-400" />
                                </div>
                                <span className="text-xs text-dark-400">{item.user}</span>
                              </div>
                            )}
                          </div>
                          {item.time && (
                            <span className="text-xs text-dark-500 whitespace-nowrap flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(item.time).toLocaleString('zh-CN', {
                                month: '2-digit',
                                day: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="col-span-2 space-y-5">
              <div className="card">
                <h2 className="text-sm font-semibold text-white mb-5 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-primary-400" />
                  三级审批流程
                </h2>
                <ApprovalFlow
                  status={approval.status}
                  stationApproval={approval.stationApproval}
                  provincialApproval={approval.provincialApproval}
                  nationalApproval={approval.nationalApproval}
                />

                <div className="mt-6 pt-5 border-t border-dark-700/50">
                  <div className="space-y-3">
                    {[
                      {
                        key: 'station',
                        title: '监测站确认',
                        role: '监测站用户',
                        step: approval.stationApproval,
                      },
                      {
                        key: 'provincial',
                        title: '省水利厅复核',
                        role: '省级用户',
                        step: approval.provincialApproval,
                      },
                      {
                        key: 'national',
                        title: '水利部批准',
                        role: '国家级用户',
                        step: approval.nationalApproval,
                      },
                    ].map((node) => {
                      const stepData = (node.step || {}) as ApprovalStep;
                      const isCompleted = !!stepData.approvedAt;
                      const isCurrent =
                        !isCompleted &&
                        ((node.key === 'station' && approval.status === 'station_pending') ||
                          (node.key === 'provincial' && approval.status === 'provincial_pending') ||
                          (node.key === 'national' && approval.status === 'national_pending'));
                      const isRejected = stepData.approved === false;

                      return (
                        <div
                          key={node.key}
                          className={cn(
                            'p-4 rounded-lg border transition-all',
                            isCurrent && 'border-primary-500/50 bg-primary-500/5',
                            !isCurrent && !isCompleted && 'border-dark-700 bg-dark-900/40',
                            isCompleted && !isRejected && 'border-success-500/30 bg-success-500/5',
                            isRejected && 'border-danger-500/30 bg-danger-500/5'
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-sm font-medium text-white">{node.title}</h4>
                                {isCurrent && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary-500/20 text-primary-400 animate-pulse-slow">
                                    当前待办
                                  </span>
                                )}
                                {isCompleted && !isRejected && (
                                  <CheckCircle2 className="w-4 h-4 text-success-500" />
                                )}
                                {isRejected && <XCircle className="w-4 h-4 text-danger-400" />}
                              </div>
                              <p className="text-xs text-dark-500 mt-0.5">{node.role}</p>
                            </div>
                          </div>
                          {isCompleted && (
                            <div className="mt-3 space-y-1.5">
                              <div className="flex items-center gap-2 text-xs">
                                <User className="w-3 h-3 text-dark-500" />
                                <span className="text-dark-400">
                                  审批人: <span className="text-white">{stepData.approvedBy}</span>
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-xs">
                                <Clock className="w-3 h-3 text-dark-500" />
                                <span className="text-dark-400">
                                  时间:{' '}
                                  <span className="text-white">
                                    {stepData.approvedAt ? new Date(stepData.approvedAt).toLocaleString('zh-CN') : '-'}
                                  </span>
                                </span>
                              </div>
                              {stepData.comment && (
                                <div className="flex items-start gap-2 text-xs mt-2">
                                  <MessageSquare className="w-3 h-3 text-dark-500 mt-0.5 flex-shrink-0" />
                                  <span className="text-dark-400 italic">"{stepData.comment}"</span>
                                </div>
                              )}
                            </div>
                          )}
                          {!isCompleted && !isCurrent && (
                            <p className="text-xs text-dark-500 mt-2">等待上一节点完成...</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {canApprove ? (
                <div className="card glow-border-primary">
                  <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                    <Send className="w-4 h-4 text-primary-400" />
                    审批操作
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs text-dark-400 mb-2">审批意见</label>
                      <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="请输入审批意见（可选）"
                        rows={4}
                        className="w-full px-4 py-3 bg-dark-900/60 border border-dark-600 rounded-lg text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all resize-none"
                      />
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={handleReject}
                        disabled={submitting}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-danger-500/15 text-danger-400 border border-danger-500/30 rounded-lg text-sm font-medium hover:bg-danger-500/25 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <XCircle className="w-4 h-4" />
                        驳回
                      </button>
                      <button
                        onClick={handleApprove}
                        disabled={submitting}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg text-sm font-medium hover:from-primary-400 hover:to-primary-500 transition-all shadow-glow-primary disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        通过
                      </button>
                    </div>
                    {user && (
                      <div className="flex items-center justify-center gap-2 text-xs text-dark-500">
                        <Shield className="w-3 h-3" />
                        当前身份: <span className="text-primary-400 font-medium">{roleLabels[user.role as UserRole] || user.role}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : ['approved', 'rejected'].includes(approval.status) ? (
                <div
                  className={cn(
                    'card flex items-center justify-center py-8',
                    approval.status === 'approved'
                      ? 'border-success-500/30 bg-success-500/5'
                      : 'border-danger-500/30 bg-danger-500/5'
                  )}
                >
                  <div className="text-center">
                    {approval.status === 'approved' ? (
                      <CheckCircle2 className="w-12 h-12 text-success-500 mx-auto mb-2" />
                    ) : (
                      <XCircle className="w-12 h-12 text-danger-400 mx-auto mb-2" />
                    )}
                    <p className={cn('text-sm font-medium', approval.status === 'approved' ? 'text-success-500' : 'text-danger-400')}>
                      {approval.status === 'approved' ? '方案已通过审批' : '方案已被驳回'}
                    </p>
                    <p className="text-xs text-dark-500 mt-1">审批流程已结束</p>
                  </div>
                </div>
              ) : (
                <div className="card">
                  <div className="text-center py-6">
                    <Clock className="w-10 h-10 text-dark-600 mx-auto mb-2" />
                    <p className="text-sm text-dark-400">当前不是您的审批环节</p>
                    <p className="text-xs text-dark-500 mt-1">请等待上一节点完成审批</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
