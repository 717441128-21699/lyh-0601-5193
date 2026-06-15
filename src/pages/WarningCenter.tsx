import { useState, useEffect, useMemo, useRef } from 'react';
import {
  AlertTriangle,
  TrendingDown,
  Activity,
  Filter,
  ChevronDown,
  ChevronUp,
  X,
  CheckCircle,
  Clock,
  Loader2,
  Send,
  FileText,
  Calendar,
  MapPin,
  Zap,
} from 'lucide-react';
import * as echarts from 'echarts';
import { warningsApi, wellsApi, subsidenceApi } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import type { Warning as ApiWarning, MonitoringWell, WaterLevelRecord, SubsidenceRecord } from '@shared/types';
import { cn } from '@/lib/utils';

type TabType = 'all' | 'pending' | 'processing' | 'resolved';

interface WarningWithDetail {
  id: string;
  type: 'water_level' | 'subsidence';
  level: 'red' | 'orange' | 'yellow';
  title: string;
  description: string;
  province: string;
  city: string;
  relatedWellId?: string;
  relatedStationId?: string;
  value: number;
  threshold: number;
  status: 'pending' | 'confirmed' | 'processing' | 'resolved';
  reportTime: string;
  confirmTime?: string;
  resolveTime?: string;
  handler?: string;
  remark?: string;
  relatedWellName?: string;
  relatedStationName?: string;
}

const levelConfig: Record<string, { label: string; color: string; bg: string; border: string; level: 1 | 2 | 3 }> = {
  red: { label: '1级（红）', color: 'text-danger-400', bg: 'bg-danger-500/15', border: 'border-danger-500/50', level: 1 },
  orange: { label: '2级（橙）', color: 'text-warning-500', bg: 'bg-warning-500/15', border: 'border-warning-500/50', level: 2 },
  yellow: { label: '3级（黄）', color: 'text-yellow-500', bg: 'bg-yellow-500/15', border: 'border-yellow-500/50', level: 3 },
};

const statusConfig: Record<string, { label: string; color: string; bg: string; icon: typeof AlertTriangle }> = {
  pending: { label: '待确认', color: 'text-danger-400', bg: 'bg-danger-500/15', icon: Clock },
  confirmed: { label: '已确认', color: 'text-warning-500', bg: 'bg-warning-500/15', icon: CheckCircle },
  processing: { label: '处理中', color: 'text-primary-400', bg: 'bg-primary-500/15', icon: Loader2 },
  resolved: { label: '已解决', color: 'text-success-500', bg: 'bg-success-500/15', icon: CheckCircle },
};

const tabConfig: { key: TabType; label: string }[] = [
  { key: 'all', label: '全部预警' },
  { key: 'pending', label: '待处理' },
  { key: 'processing', label: '处理中' },
  { key: 'resolved', label: '已解决' },
];

const levelOptions = [
  { name: '全部等级', value: '' },
  { name: '1级（红）', value: 'red' },
  { name: '2级（橙）', value: 'orange' },
  { name: '3级（黄）', value: 'yellow' },
];

const typeOptions = [
  { name: '全部类型', value: '' },
  { name: '水位下降', value: 'water_level' },
  { name: '地面沉降', value: 'subsidence' },
];

const provinces = [
  { name: '全部区域', value: '' },
  { name: '河北省', value: '河北省' },
  { name: '山东省', value: '山东省' },
  { name: '河南省', value: '河南省' },
  { name: '江苏省', value: '江苏省' },
  { name: '山西省', value: '山西省' },
  { name: '陕西省', value: '陕西省' },
];

const levelNumberToColor = (level: 1 | 2 | 3): 'red' | 'orange' | 'yellow' => {
  if (level === 1) return 'red';
  if (level === 2) return 'orange';
  return 'yellow';
};

const warningTitles = {
  water_level: [
    '地下水位持续下降预警',
    '水位超警戒阈值预警',
    '含水层水位异常预警',
    '水位快速下降预警',
  ],
  subsidence: [
    '地面沉降速率超标预警',
    '累计沉降量超限预警',
    '沉降异常加速预警',
    '区域沉降扩展预警',
  ],
};

const adaptWarning = (w: ApiWarning, wells: MonitoringWell[]): WarningWithDetail => {
  const levelColor = levelNumberToColor(w.level);
  const relatedWellId = w.relatedWells?.[0];
  const well = relatedWellId ? wells.find((mw) => mw.id === relatedWellId) : undefined;

  return {
    id: w.id,
    type: w.type,
    level: levelColor,
    title: warningTitles[w.type][Math.floor(Math.random() * warningTitles[w.type].length)],
    description: w.description,
    province: w.regionName,
    city: well?.city || '',
    relatedWellId,
    relatedStationId: w.type === 'subsidence' ? w.relatedWells?.[0] : undefined,
    value: 0,
    threshold: 0,
    status: w.status,
    reportTime: w.triggeredAt,
    relatedWellName: well?.name,
    relatedStationName: w.type === 'subsidence' ? '沉降监测站' : undefined,
  };
};

export default function WarningCenter() {
  const chartRef = useRef<HTMLDivElement>(null);
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(true);
  const [levelFilter, setLevelFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiWarnings, setApiWarnings] = useState<ApiWarning[]>([]);
  const [wells, setWells] = useState<MonitoringWell[]>([]);
  const [waterLevelRecords, setWaterLevelRecords] = useState<WaterLevelRecord[]>([]);
  const [subsidenceRecords, setSubsidenceRecords] = useState<SubsidenceRecord[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const loadData = async () => {
    setApiWarnings([]);
    setWells([]);
    setWaterLevelRecords([]);
    setSubsidenceRecords([]);
    setExpandedId(null);

    setLoading(true);
    setError(null);
    try {
      const params = user?.role !== 'national' && user?.regionCode
        ? { regionCode: user.regionCode }
        : undefined;

      const [warningsRes, wellsRes] = await Promise.all([
        warningsApi.getWarnings(params),
        wellsApi.getWells(params),
      ]);

      if (warningsRes.success && warningsRes.data) {
        setApiWarnings(warningsRes.data);
      } else {
        setError(warningsRes.error || '加载预警数据失败');
      }

      if (wellsRes.success && wellsRes.data) {
        setWells(wellsRes.data);
      }

      const allWaterLevels: WaterLevelRecord[] = [];
      if (wellsRes.success && wellsRes.data) {
        const levelPromises = wellsRes.data.slice(0, 10).map((well) =>
          wellsApi.getWaterLevels(well.id, { days: 90 }).then((res) => {
            if (res.success && res.data) {
              allWaterLevels.push(...res.data);
            }
          })
        );
        await Promise.all(levelPromises);
      }
      setWaterLevelRecords(allWaterLevels);

      const subsidenceRes = await subsidenceApi.getRecords({ months: 12 });
      if (subsidenceRes.success && subsidenceRes.data) {
        setSubsidenceRecords(subsidenceRes.data);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id, user?.role, user?.regionCode]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleConfirmWarning = async (warningId: string) => {
    setActionLoading(`confirm-${warningId}`);
    try {
      const res = await warningsApi.confirmWarning(warningId);
      if (res.success) {
        setApiWarnings((prev) =>
          prev.map((w) => (w.id === warningId ? { ...w, status: 'confirmed' as const } : w))
        );
        showToast(res.message || '预警已确认', 'success');
      } else {
        setError(res.error || '确认预警失败');
        showToast(res.error || '确认预警失败', 'error');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : '确认预警失败';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCreateApproval = async (warningId: string) => {
    setActionLoading(`approval-${warningId}`);
    try {
      const res = await warningsApi.createApprovalFromWarning(warningId, {
        proposedBy: user?.username,
      });
      if (res.success) {
        if (res.warning) {
          setApiWarnings((prev) =>
            prev.map((w) => (w.id === warningId ? res.warning! : w))
          );
        } else {
          setApiWarnings((prev) =>
            prev.map((w) => (w.id === warningId ? { ...w, status: 'processing' as const } : w))
          );
        }
        const isExisting = res.message === '审批方案已存在';
        showToast(res.message || '压采方案已生成，等待审批', isExisting ? 'info' : 'success');
      } else {
        setError(res.error || '生成压采方案失败');
        showToast(res.error || '生成压采方案失败', 'error');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : '生成压采方案失败';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const warningsWithDetail = useMemo<WarningWithDetail[]>(() => {
    return apiWarnings.map((w) => adaptWarning(w, wells));
  }, [apiWarnings, wells]);

  const filteredWarnings = useMemo(() => {
    return warningsWithDetail.filter((w) => {
      if (activeTab === 'pending' && w.status !== 'pending') return false;
      if (activeTab === 'processing' && !['confirmed', 'processing'].includes(w.status)) return false;
      if (activeTab === 'resolved' && w.status !== 'resolved') return false;
      if (levelFilter && w.level !== levelFilter) return false;
      if (typeFilter && w.type !== typeFilter) return false;
      if (regionFilter && w.province !== regionFilter) return false;
      if (startDate && new Date(w.reportTime) < new Date(startDate)) return false;
      if (endDate && new Date(w.reportTime) > new Date(endDate + 'T23:59:59')) return false;
      return true;
    });
  }, [warningsWithDetail, activeTab, levelFilter, typeFilter, regionFilter, startDate, endDate]);

  const stats = useMemo(() => ({
    total: apiWarnings.length,
    pending: apiWarnings.filter((w) => w.status === 'pending').length,
    processing: apiWarnings.filter((w) => ['confirmed', 'processing'].includes(w.status)).length,
    resolved: apiWarnings.filter((w) => w.status === 'resolved').length,
  }), [apiWarnings]);

  const expandedWarning = useMemo(
    () => (expandedId ? filteredWarnings.find((w) => w.id === expandedId) : null),
    [expandedId, filteredWarnings]
  );

  useEffect(() => {
    if (!chartRef.current || !expandedWarning) return;

    const chart = echarts.init(chartRef.current, 'dark');

    if (expandedWarning.type === 'water_level') {
      const wellRecords = waterLevelRecords
        .filter((r) => r.wellId === expandedWarning.relatedWellId)
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

      const dates = wellRecords.map((r) => r.timestamp.slice(0, 10));
      const levels = wellRecords.map((r) => r.waterLevel);

      chart.setOption({
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          borderColor: '#334155',
          textStyle: { color: '#E2E8F0' },
        },
        grid: { left: 60, right: 30, top: 30, bottom: 40 },
        xAxis: {
          type: 'category',
          data: dates,
          boundaryGap: false,
          axisLabel: { color: '#64748B', formatter: (v: string) => v.slice(5), interval: 5 },
          axisLine: { lineStyle: { color: '#334155' } },
        },
        yAxis: {
          type: 'value',
          name: '水位 (m)',
          nameTextStyle: { color: '#64748B' },
          axisLabel: { color: '#64748B' },
          splitLine: { lineStyle: { color: '#1E293B' } },
        },
        series: [
          {
            type: 'line',
            data: levels,
            smooth: true,
            lineStyle: { color: '#1A86FF', width: 2.5 },
            itemStyle: { color: '#1A86FF' },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(26, 134, 255, 0.3)' },
                { offset: 1, color: 'rgba(26, 134, 255, 0.02)' },
              ]),
            },
          },
        ],
      });
    } else {
      const stationRecords = subsidenceRecords
        .filter((r) => r.pointId === expandedWarning.relatedStationId)
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

      const months = stationRecords.map((r) => r.timestamp.slice(0, 7));
      const cumulative = stationRecords.map((r) => r.cumulativeSubsidence);
      const monthly = stationRecords.map((r) => r.subsidenceRate);

      chart.setOption({
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          borderColor: '#334155',
          textStyle: { color: '#E2E8F0' },
        },
        legend: {
          data: ['累计沉降', '月沉降'],
          textStyle: { color: '#94A3B8' },
          top: 0,
        },
        grid: { left: 60, right: 60, top: 35, bottom: 40 },
        xAxis: {
          type: 'category',
          data: months,
          boundaryGap: false,
          axisLabel: { color: '#64748B' },
          axisLine: { lineStyle: { color: '#334155' } },
        },
        yAxis: [
          {
            type: 'value',
            name: '累计 (mm)',
            nameTextStyle: { color: '#64748B' },
            axisLabel: { color: '#64748B' },
            splitLine: { lineStyle: { color: '#1E293B' } },
          },
          {
            type: 'value',
            name: '月沉降 (mm)',
            nameTextStyle: { color: '#64748B' },
            axisLabel: { color: '#64748B' },
            splitLine: { show: false },
          },
        ],
        series: [
          {
            name: '累计沉降',
            type: 'line',
            data: cumulative,
            smooth: true,
            lineStyle: { color: '#E53935', width: 2.5 },
            itemStyle: { color: '#E53935' },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(229, 57, 53, 0.25)' },
                { offset: 1, color: 'rgba(229, 57, 53, 0.02)' },
              ]),
            },
          },
          {
            name: '月沉降',
            type: 'bar',
            yAxisIndex: 1,
            data: monthly,
            itemStyle: { color: '#FF8C00', borderRadius: [4, 4, 0, 0] },
            barWidth: 16,
          },
        ],
      });
    }

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
    };
  }, [expandedWarning, waterLevelRecords, subsidenceRecords]);

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen tech-bg">
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-[slideIn_0.3s_ease-out]">
          <div
            className={cn(
              'flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg border backdrop-blur-sm',
              toast.type === 'success' && 'bg-success-500/20 border-success-500/50 text-success-400',
              toast.type === 'error' && 'bg-danger-500/20 border-danger-500/50 text-danger-400',
              toast.type === 'info' && 'bg-primary-500/20 border-primary-500/50 text-primary-400'
            )}
          >
            {toast.type === 'success' && <CheckCircle className="w-5 h-5" />}
            {toast.type === 'error' && <AlertTriangle className="w-5 h-5" />}
            {toast.type === 'info' && <Zap className="w-5 h-5" />}
            <span className="text-sm font-medium">{toast.message}</span>
            <button
              onClick={() => setToast(null)}
              className="ml-2 opacity-60 hover:opacity-100 transition-opacity"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      <div className="relative z-10 p-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-white">预警中心</h1>
          <p className="text-sm text-dark-400 mt-1">地下水超采与地面沉降预警信息管理</p>
        </div>

        <div className="grid grid-cols-4 gap-4">
          {[
            { label: '预警总数', value: stats.total, color: 'primary', icon: AlertTriangle },
            { label: '待处理', value: stats.pending, color: 'danger', icon: Clock },
            { label: '处理中', value: stats.processing, color: 'warning', icon: Loader2 },
            { label: '已解决', value: stats.resolved, color: 'success', icon: CheckCircle },
          ].map((s) => {
            const Icon = s.icon;
            const colorMap: Record<string, { text: string; bg: string; border: string }> = {
              primary: { text: 'text-primary-400', bg: 'bg-primary-500/10', border: 'border-primary-500/30' },
              danger: { text: 'text-danger-400', bg: 'bg-danger-500/10', border: 'border-danger-500/30' },
              warning: { text: 'text-warning-500', bg: 'bg-warning-500/10', border: 'border-warning-500/30' },
              success: { text: 'text-success-500', bg: 'bg-success-500/10', border: 'border-success-500/30' },
            };
            const c = colorMap[s.color];
            return (
              <div key={s.label} className={cn('card flex items-center gap-4', c.border)}>
                <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', c.bg)}>
                  <Icon className={cn('w-6 h-6', c.text)} />
                </div>
                <div>
                  <p className="text-sm text-dark-400">{s.label}</p>
                  <p className={cn('text-2xl font-bold mt-0.5', c.text)}>{s.value}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="glow-border">
          <div className="flex items-center border-b border-dark-600">
            {tabConfig.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'px-5 py-3 text-sm font-medium transition-all relative',
                  activeTab === tab.key
                    ? 'text-primary-400'
                    : 'text-dark-400 hover:text-white'
                )}
              >
                {tab.label}
                {activeTab === tab.key && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-400" />
                )}
              </button>
            ))}
          </div>

          <div className="p-4 border-b border-dark-600">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-primary-400" />
                <span className="text-sm font-medium text-white">筛选条件</span>
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="text-dark-400 hover:text-white transition-colors"
              >
                {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {showFilters && (
              <div className="grid grid-cols-5 gap-4 mt-4">
                <div>
                  <label className="text-xs text-dark-400 mb-1.5 block">预警等级</label>
                  <select
                    value={levelFilter}
                    onChange={(e) => setLevelFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
                  >
                    {levelOptions.map((o) => (
                      <option key={o.value} value={o.value}>{o.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-dark-400 mb-1.5 block">预警类型</label>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
                  >
                    {typeOptions.map((o) => (
                      <option key={o.value} value={o.value}>{o.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-dark-400 mb-1.5 block">区域</label>
                  <select
                    value={regionFilter}
                    onChange={(e) => setRegionFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
                  >
                    {provinces.map((o) => (
                      <option key={o.value} value={o.value}>{o.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-dark-400 mb-1.5 block">开始时间</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-dark-400 mb-1.5 block">结束时间</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="px-4 py-3 bg-danger-500/10 border-b border-danger-500/30 flex items-center justify-between">
              <span className="text-sm text-danger-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                {error}
              </span>
              <button
                onClick={() => setError(null)}
                className="text-danger-400 hover:text-danger-300 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="p-4 space-y-3 max-h-[calc(100vh-480px)] overflow-y-auto">
            {loading ? (
              <div className="py-16 text-center text-dark-400">
                <Loader2 className="w-12 h-12 mx-auto mb-3 animate-spin opacity-60" />
                <p>加载中...</p>
              </div>
            ) : filteredWarnings.length === 0 ? (
              <div className="py-16 text-center text-dark-400">
                <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p>暂无符合条件的预警信息</p>
              </div>
            ) : (
              filteredWarnings.map((w) => {
                const lc = levelConfig[w.level];
                const sc = statusConfig[w.status];
                const TypeIcon = w.type === 'water_level' ? TrendingDown : Activity;
                const isExpanded = expandedId === w.id;
                const isConfirmLoading = actionLoading === `confirm-${w.id}`;
                const isApprovalLoading = actionLoading === `approval-${w.id}`;

                return (
                  <div
                    key={w.id}
                    className={cn(
                      'rounded-xl border transition-all overflow-hidden',
                      isExpanded ? lc.border : 'border-dark-600 hover:border-dark-500',
                      'bg-dark-800/60 backdrop-blur'
                    )}
                  >
                    <div
                      className="p-4 cursor-pointer"
                      onClick={() => setExpandedId(isExpanded ? null : w.id)}
                    >
                      <div className="flex items-start gap-4">
                        <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0', lc.bg)}>
                          <TypeIcon className={cn('w-5 h-5', lc.color)} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className={cn('px-2 py-0.5 rounded text-xs font-medium', lc.bg, lc.color)}>
                              {lc.label}
                            </span>
                            <span className={cn('px-2 py-0.5 rounded text-xs', sc.bg, sc.color)}>
                              {sc.label}
                            </span>
                            <h3 className="text-sm font-semibold text-white truncate">{w.title}</h3>
                          </div>
                          <p className="text-sm text-dark-300 mb-2 line-clamp-1">{w.description}</p>
                          <div className="flex items-center gap-4 text-xs text-dark-400 flex-wrap">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {w.province} · {w.city}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTime(w.reportTime)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {w.relatedWellName && (
                            <span className="text-xs text-dark-400 bg-dark-700/50 px-2 py-1 rounded">
                              {w.relatedWellName}
                            </span>
                          )}
                          {isExpanded ? (
                            <ChevronUp className="w-5 h-5 text-dark-400" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-dark-400" />
                          )}
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-dark-600 p-4 space-y-4 bg-dark-700/20">
                        <div ref={chartRef} style={{ height: 240 }} />

                        <div className="grid grid-cols-2 gap-4">
                          <div className="glow-border p-4">
                            <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                              <Send className="w-4 h-4 text-primary-400" />
                              推送记录
                            </h4>
                            <div className="space-y-2">
                              {[
                                { target: '市水利局', time: w.reportTime, status: '已送达' },
                                { target: '省水利厅', time: w.reportTime, status: '已送达' },
                                { target: '国家监测中心', time: w.reportTime, status: '已送达' },
                              ].map((push, idx) => (
                                <div key={idx} className="flex items-center justify-between text-sm py-1.5 border-b border-dark-600/50 last:border-0">
                                  <span className="text-dark-300">{push.target}</span>
                                  <div className="flex items-center gap-3">
                                    <span className="text-xs text-dark-400">{formatTime(push.time)}</span>
                                    <span className="text-xs text-success-500 flex items-center gap-1">
                                      <CheckCircle className="w-3 h-3" />
                                      {push.status}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="glow-border p-4">
                            <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                              <FileText className="w-4 h-4 text-primary-400" />
                              关联审批流程
                            </h4>
                            <div className="space-y-2">
                              <div className="p-3 bg-dark-700/50 rounded-lg border border-dark-600/50">
                                <p className="text-sm text-white font-medium">压采方案审批</p>
                                <p className="text-xs text-dark-400 mt-1">地下水压采应急方案</p>
                                <div className="flex items-center gap-2 mt-2">
                                  <span className="text-xs px-2 py-0.5 rounded bg-warning-500/15 text-warning-500">
                                    审批中
                                  </span>
                                  <span className="text-xs text-dark-400">当前：省级复核</span>
                                </div>
                              </div>
                              <button className="w-full py-2 text-xs text-primary-400 hover:text-primary-300 hover:bg-primary-500/10 rounded-lg transition-colors border border-primary-500/30">
                                查看全部审批流程
                              </button>
                            </div>
                          </div>
                        </div>

                        {w.status === 'pending' && (
                          <div className="flex items-center gap-3 pt-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleConfirmWarning(w.id);
                              }}
                              disabled={isConfirmLoading || isApprovalLoading}
                              className="flex-1 py-2.5 bg-primary-500/20 border border-primary-500/40 rounded-lg text-primary-400 hover:bg-primary-500/30 transition-all flex items-center justify-center gap-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isConfirmLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <CheckCircle className="w-4 h-4" />
                              )}
                              确认预警
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCreateApproval(w.id);
                              }}
                              disabled={isConfirmLoading || isApprovalLoading}
                              className="flex-1 py-2.5 bg-warning-500/20 border border-warning-500/40 rounded-lg text-warning-500 hover:bg-warning-500/30 transition-all flex items-center justify-center gap-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isApprovalLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <FileText className="w-4 h-4" />
                              )}
                              生成压采方案
                            </button>
                            <button className="px-4 py-2.5 bg-dark-700 border border-dark-600 rounded-lg text-dark-300 hover:text-white hover:border-dark-500 transition-all flex items-center gap-2 text-sm">
                              <X className="w-4 h-4" />
                              忽略
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
