import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  Calendar,
  ChevronRight,
  MapPin,
  Clock,
  User,
  FileText,
  ArrowDownToLine,
  ArrowUpFromLine,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { approvalsApi } from '@/services/api';
import ApprovalFlow from '@/components/ApprovalFlow';
import type { Approval, ApprovalType, ApprovalStatus } from '@shared/types';
import { useAuthStore } from '@/store/authStore';

type TabKey = 'pending' | 'my' | 'completed' | 'all';

const tabs: { key: TabKey; label: string }[] = [
  { key: 'pending', label: '待我审批' },
  { key: 'my', label: '我发起的' },
  { key: 'completed', label: '已完成' },
  { key: 'all', label: '全部' },
];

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

const warningLevelConfig: Record<number, { label: string; color: string; bg: string }> = {
  1: { label: '1级（红）', color: 'text-danger-400', bg: 'bg-danger-500/15' },
  2: { label: '2级（橙）', color: 'text-warning-500', bg: 'bg-warning-500/15' },
  3: { label: '3级（黄）', color: 'text-yellow-500', bg: 'bg-yellow-500/15' },
};

const stageLabels = ['监测站确认', '省厅复核', '水利部批准'];

function getCurrentStage(status: ApprovalStatus): number {
  if (status === 'station_pending') return 0;
  if (status === 'provincial_pending') return 1;
  if (status === 'national_pending') return 2;
  if (status === 'approved') return 3;
  return 0;
}

function getProgressPercent(status: ApprovalStatus): number {
  if (status === 'approved') return 100;
  if (status === 'rejected') return 0;
  if (status === 'station_pending') return 16;
  if (status === 'provincial_pending') return 50;
  if (status === 'national_pending') return 83;
  return 0;
}

export default function ApprovalManagement() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabKey>('pending');
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [warningIdFilter, setWarningIdFilter] = useState('');
  const [filters, setFilters] = useState({
    type: '' as ApprovalType | '',
    stage: '',
    dateRange: '',
  });

  useEffect(() => {
    fetchApprovals();
  }, [activeTab, user?.id, user?.role, user?.regionCode, warningIdFilter]);

  const fetchApprovals = async () => {
    setApprovals([]);
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (user && user.role !== 'national') {
        params.regionCode = user.regionCode;
      }
      if (warningIdFilter) {
        params.warningId = warningIdFilter;
      }
      const res = await approvalsApi.getApprovals(params);
      if (res.success && res.data) {
        setApprovals(res.data);
      }
    } catch (error) {
      console.error('获取审批列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredApprovals = useMemo(() => {
    let result = [...approvals];

    if (activeTab === 'pending') {
      result = result.filter((a) =>
        ['station_pending', 'provincial_pending', 'national_pending'].includes(a.status)
      );
    } else if (activeTab === 'my') {
      result = result.filter((a) => a.proposedBy === user?.name || a.proposedBy === user?.id);
    } else if (activeTab === 'completed') {
      result = result.filter((a) => ['approved', 'rejected'].includes(a.status));
    }

    if (filters.type) {
      result = result.filter((a) => a.type === filters.type);
    }

    if (filters.stage) {
      const stageMap: Record<string, ApprovalStatus[]> = {
        '0': ['station_pending'],
        '1': ['provincial_pending'],
        '2': ['national_pending'],
        '3': ['approved'],
      };
      result = result.filter((a) => stageMap[filters.stage]?.includes(a.status));
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q)
      );
    }

    return result;
  }, [approvals, activeTab, filters, searchQuery, user]);

  const counts = useMemo(() => {
    return {
      pending: approvals.filter((a) =>
        ['station_pending', 'provincial_pending', 'national_pending'].includes(a.status)
      ).length,
      my: approvals.filter((a) => a.proposedBy === user?.name || a.proposedBy === user?.id).length,
      completed: approvals.filter((a) => ['approved', 'rejected'].includes(a.status)).length,
      all: approvals.length,
    };
  }, [approvals, user]);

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
        <header className="border-b border-dark-700 bg-dark-800/80 backdrop-blur-sm">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <FileText className="w-6 h-6 text-primary-400" />
                  审批管理
                </h1>
                <p className="text-sm text-dark-400 mt-1">方案审批流程管理与跟踪</p>
              </div>
            </div>
          </div>

          <div className="px-6 border-t border-dark-700/50">
            <div className="flex gap-6">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'relative py-3 text-sm font-medium transition-colors',
                    activeTab === tab.key
                      ? 'text-primary-400'
                      : 'text-dark-400 hover:text-white'
                  )}
                >
                  {tab.label}
                  {counts[tab.key] > 0 && (
                    <span
                      className={cn(
                        'ml-1.5 px-1.5 py-0.5 rounded-full text-xs font-semibold',
                        activeTab === tab.key
                          ? 'bg-primary-500/20 text-primary-400'
                          : 'bg-dark-700 text-dark-400'
                      )}
                    >
                      {counts[tab.key]}
                    </span>
                  )}
                  {activeTab === tab.key && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary-500 to-transparent" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="p-6">
          <div className="card mb-5">
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative flex-1 min-w-[280px] max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
                <input
                  type="text"
                  placeholder="搜索方案标题、内容..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-dark-900/60 border border-dark-600 rounded-lg text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all"
                />
              </div>

              <div className="relative min-w-[240px]">
                <AlertCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
                <input
                  type="text"
                  placeholder="按预警ID或关键词筛选..."
                  value={warningIdFilter}
                  onChange={(e) => setWarningIdFilter(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-dark-900/60 border border-dark-600 rounded-lg text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all"
                />
              </div>

              <div className="flex items-center gap-3">
                <Filter className="w-4 h-4 text-dark-500" />
                <select
                  value={filters.type}
                  onChange={(e) => setFilters({ ...filters, type: e.target.value as ApprovalType | '' })}
                  className="px-3 py-2 bg-dark-900/60 border border-dark-600 rounded-lg text-sm text-white focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 cursor-pointer"
                >
                  <option value="">全部类型</option>
                  <option value="pumping_reduction">压采方案</option>
                  <option value="recharge">回灌方案</option>
                </select>

                <select
                  value={filters.stage}
                  onChange={(e) => setFilters({ ...filters, stage: e.target.value })}
                  className="px-3 py-2 bg-dark-900/60 border border-dark-600 rounded-lg text-sm text-white focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 cursor-pointer"
                >
                  <option value="">全部阶段</option>
                  <option value="0">监测站确认</option>
                  <option value="1">省厅复核</option>
                  <option value="2">水利部批准</option>
                  <option value="3">已完成</option>
                </select>

                <div className="flex items-center gap-2 px-3 py-2 bg-dark-900/60 border border-dark-600 rounded-lg">
                  <Calendar className="w-4 h-4 text-dark-500" />
                  <select
                    value={filters.dateRange}
                    onChange={(e) => setFilters({ ...filters, dateRange: e.target.value })}
                    className="bg-transparent text-sm text-white focus:outline-none cursor-pointer"
                  >
                    <option value="" className="bg-dark-800">
                      全部时间
                    </option>
                    <option value="7" className="bg-dark-800">
                      最近7天
                    </option>
                    <option value="30" className="bg-dark-800">
                      最近30天
                    </option>
                    <option value="90" className="bg-dark-800">
                      最近90天
                    </option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredApprovals.length === 0 ? (
            <div className="card flex flex-col items-center justify-center py-20">
              <AlertCircle className="w-12 h-12 text-dark-600 mb-3" />
              <p className="text-dark-400">暂无审批数据</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredApprovals.map((approval) => {
                const TypeIcon = typeIcons[approval.type];
                const status = statusConfig[approval.status];
                const currentStage = getCurrentStage(approval.status);
                const progress = getProgressPercent(approval.status);
                const StatusIcon =
                  approval.status === 'approved'
                    ? CheckCircle2
                    : approval.status === 'rejected'
                    ? XCircle
                    : Clock;

                return (
                  <div
                    key={approval.id}
                    onClick={() => navigate(`/approvals/${approval.id}`)}
                    className="card cursor-pointer hover:border-primary-500/50 transition-all group"
                  >
                    <div className="flex items-start gap-5">
                      <div
                        className={cn(
                          'w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0',
                          approval.type === 'pumping_reduction'
                            ? 'bg-warning-500/15'
                            : 'bg-primary-500/15'
                        )}
                      >
                        <TypeIcon
                          className={cn(
                            'w-6 h-6',
                            approval.type === 'pumping_reduction'
                              ? 'text-warning-500'
                              : 'text-primary-400'
                          )}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <h3 className="text-base font-semibold text-white truncate group-hover:text-primary-400 transition-colors">
                                {approval.title}
                              </h3>
                              <span
                                className={cn(
                                  'px-2 py-0.5 rounded text-xs font-medium flex-shrink-0',
                                  status.bg,
                                  status.color
                                )}
                              >
                                {status.label}
                              </span>
                              <span className="px-2 py-0.5 rounded text-xs font-medium bg-dark-700 text-dark-300 flex-shrink-0">
                                {typeLabels[approval.type]}
                              </span>
                              {approval.warningData && (
                                <>
                                  <span
                                    className={cn(
                                      'px-2 py-0.5 rounded text-xs font-medium flex-shrink-0',
                                      warningLevelConfig[approval.warningData.level].bg,
                                      warningLevelConfig[approval.warningData.level].color
                                    )}
                                  >
                                    {warningLevelConfig[approval.warningData.level].label}
                                  </span>
                                  <span className="px-2 py-0.5 rounded text-xs font-medium bg-primary-500/15 text-primary-400 flex-shrink-0 max-w-[200px] truncate">
                                    {approval.warningData.title || '关联预警'}
                                  </span>
                                </>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-dark-400">
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5" />
                                关联预警区域 #{approval.warningId}
                              </span>
                              <span className="flex items-center gap-1">
                                <User className="w-3.5 h-3.5" />
                                {approval.proposedBy}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {new Date(approval.createdAt).toLocaleString('zh-CN', {
                                  year: 'numeric',
                                  month: '2-digit',
                                  day: '2-digit',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          </div>

                          <ChevronRight className="w-5 h-5 text-dark-600 group-hover:text-primary-400 transition-colors flex-shrink-0 mt-1" />
                        </div>

                        <p className="text-sm text-dark-400 mt-2 line-clamp-1">
                          {approval.content}
                        </p>

                        <div className="mt-4">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-dark-400">当前阶段:</span>
                              <span className="text-xs font-medium text-white flex items-center gap-1">
                                <StatusIcon
                                  className={cn(
                                    'w-3.5 h-3.5',
                                    approval.status === 'approved'
                                      ? 'text-success-500'
                                      : approval.status === 'rejected'
                                      ? 'text-danger-400'
                                      : 'text-primary-400'
                                  )}
                                />
                                {approval.status === 'approved'
                                  ? '审批完成'
                                  : approval.status === 'rejected'
                                  ? '已驳回'
                                  : stageLabels[currentStage]}
                              </span>
                            </div>
                            <span className="text-xs text-dark-500">{progress}%</span>
                          </div>

                          <div className="h-1.5 bg-dark-700 rounded-full overflow-hidden">
                            <div
                              className={cn(
                                'h-full rounded-full transition-all duration-500',
                                approval.status === 'rejected'
                                  ? 'bg-gradient-to-r from-danger-500 to-danger-400'
                                  : approval.status === 'approved'
                                  ? 'bg-gradient-to-r from-success-600 to-success-500'
                                  : 'bg-gradient-to-r from-primary-600 to-primary-400'
                              )}
                              style={{ width: `${progress}%` }}
                            />
                          </div>

                          <div className="mt-3">
                            <ApprovalFlow
                              status={approval.status}
                              stationApproval={approval.stationApproval}
                              provincialApproval={approval.provincialApproval}
                              nationalApproval={approval.nationalApproval}
                              className="!w-full"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
