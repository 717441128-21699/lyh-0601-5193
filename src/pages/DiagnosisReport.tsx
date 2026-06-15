import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  CalendarDays,
  MapPin,
  ChevronDown,
  Plus,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Shield,
  ChevronRight,
  FileBarChart,
} from 'lucide-react';
import { reportsApi } from '@/services/api';
import type { ReportLevel } from '@shared/types';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

interface ReportListItem {
  id: string;
  title: string;
  reportDate: string;
  regionCode: string;
  regionName: string;
  level: ReportLevel;
  complianceRate: number;
  hotspotCount: number;
  recommendationCount: number;
}

const levelMap: Record<ReportLevel, { label: string; color: string; bg: string; icon: typeof FileText }> = {
  weekly: { label: '周报', color: 'text-primary-400', bg: 'bg-primary-500/15', icon: FileBarChart },
  monthly: { label: '月报', color: 'text-warning-500', bg: 'bg-warning-500/15', icon: FileText },
};

export default function DiagnosisReport() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState<ReportLevel | 'all'>('all');
  const [region, setRegion] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [generating, setGenerating] = useState(false);

  const loadReports = useCallback(async () => {
    setReports([]);
    setLoading(true);
    const params: Record<string, string | undefined> = {};
    if (level !== 'all') params.level = level;
    if (region !== 'all') params.regionCode = region;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (user && user.role !== 'national') {
      params.regionCode = user.regionCode;
    }

    const res = await reportsApi.getReports(params);
    if (res.success && res.data) {
      setReports(res.data as ReportListItem[]);
    }
    setLoading(false);
  }, [level, region, startDate, endDate, user?.id, user?.role, user?.regionCode]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const filteredReports = useMemo(() => {
    return reports;
  }, [reports]);

  const regions = [
    { code: 'all', name: '全部区域' },
    { code: '000000', name: '全国' },
    { code: '130000', name: '河北省' },
    { code: '370000', name: '山东省' },
    { code: '410000', name: '河南省' },
  ];

  const handleGenerate = async () => {
    setGenerating(true);
    setTimeout(() => {
      setGenerating(false);
      loadReports();
    }, 1500);
  };

  const stats = useMemo(() => {
    const total = filteredReports.length;
    const avgCompliance =
      total > 0
        ? (
            filteredReports.reduce((sum, r) => sum + r.complianceRate, 0) / total
          ).toFixed(1)
        : '0';
    const totalHotspots = filteredReports.reduce((sum, r) => sum + r.hotspotCount, 0);
    return { total, avgCompliance, totalHotspots };
  }, [filteredReports]);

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

      <div className="relative z-10 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <FileText className="w-6 h-6 text-primary-400" />
              诊断报告列表
            </h1>
            <p className="text-sm text-dark-400 mt-1">地下水监测与地面沉降分析诊断报告</p>
          </div>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 text-white text-sm font-medium hover:from-primary-400 hover:to-primary-500 shadow-glow-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Plus className={cn('w-4 h-4', generating && 'animate-spin')} />
            {generating ? '生成中...' : '生成报告'}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-5 mb-5">
          <div className="bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-dark-400 mb-2">报告总数</p>
                <p className="text-3xl font-bold text-white">
                  {stats.total}
                  <span className="text-sm font-normal text-dark-400 ml-1">份</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-primary-500/15 flex items-center justify-center">
                <FileText className="w-6 h-6 text-primary-400" />
              </div>
            </div>
          </div>
          <div className="bg-dark-800/60 backdrop-blur border border-success-500/30 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-dark-400 mb-2">平均合规率</p>
                <p className="text-3xl font-bold text-success-500">
                  {stats.avgCompliance}
                  <span className="text-sm font-normal text-dark-400 ml-1">%</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-success-500/15 flex items-center justify-center">
                <Shield className="w-6 h-6 text-success-500" />
              </div>
            </div>
          </div>
          <div className="bg-dark-800/60 backdrop-blur border border-danger-500/30 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-dark-400 mb-2">沉降热点总计</p>
                <p className="text-3xl font-bold text-danger-500">
                  {stats.totalHotspots}
                  <span className="text-sm font-normal text-dark-400 ml-1">个</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-danger-500/15 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-danger-500" />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5 mb-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-dark-400" />
              <span className="text-sm text-dark-400">报告类型：</span>
              <div className="relative">
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value as ReportLevel | 'all')}
                  className="appearance-none pl-3 pr-8 py-2 rounded-lg bg-dark-700 border border-dark-600 text-dark-100 text-sm font-medium focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-colors cursor-pointer"
                >
                  <option value="all">全部类型</option>
                  <option value="weekly">周报</option>
                  <option value="monthly">月报</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400 pointer-events-none" />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-dark-400" />
              <span className="text-sm text-dark-400">区域：</span>
              <div className="relative">
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="appearance-none pl-3 pr-8 py-2 rounded-lg bg-dark-700 border border-dark-600 text-dark-100 text-sm font-medium focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-colors cursor-pointer"
                >
                  {regions.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400 pointer-events-none" />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-dark-400" />
              <span className="text-sm text-dark-400">时间：</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-2 rounded-lg bg-dark-700 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-colors"
              />
              <span className="text-dark-500">至</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-2 rounded-lg bg-dark-700 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-colors"
              />
            </div>

            <div className="flex-1" />
          </div>
        </div>

        <div>
          {loading ? (
            <div className="py-20 text-center text-dark-400">加载中...</div>
          ) : filteredReports.length === 0 ? (
            <div className="py-20 text-center text-dark-400">暂无诊断报告</div>
          ) : (
            <div className="grid grid-cols-2 gap-5">
              {filteredReports.map((report) => {
                const lm = levelMap[report.level];
                const LevelIcon = lm.icon;
                const waterLevelChange = (Math.random() * 6 - 3).toFixed(2);
                const isWaterRising = Number(waterLevelChange) > 0;
                return (
                  <div
                    key={report.id}
                    onClick={() => navigate(`/reports/${report.id}`)}
                    className="group bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5 cursor-pointer hover:border-primary-500/50 hover:shadow-glow-primary transition-all duration-300 overflow-hidden relative"
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary-500/10 to-transparent rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />

                    <div className="relative z-10">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              'w-11 h-11 rounded-xl flex items-center justify-center',
                              lm.bg
                            )}
                          >
                            <LevelIcon className={cn('w-5 h-5', lm.color)} />
                          </div>
                          <div>
                            <h3 className="text-base font-semibold text-white group-hover:text-primary-400 transition-colors">
                              {report.title}
                            </h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', lm.bg, lm.color)}>
                                {lm.label}
                              </span>
                              <span className="text-xs text-dark-400 flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {report.regionName}
                              </span>
                              <span className="text-xs text-dark-400 flex items-center gap-1">
                                <CalendarDays className="w-3 h-3" />
                                {report.reportDate}
                              </span>
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-dark-500 group-hover:text-primary-400 transition-colors" />
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-dark-700/40 rounded-lg p-3">
                          <p className="text-xs text-dark-400 mb-1.5">水位同比</p>
                          <div className="flex items-baseline gap-1">
                            {isWaterRising ? (
                              <TrendingUp className="w-4 h-4 text-success-500" />
                            ) : (
                              <TrendingDown className="w-4 h-4 text-danger-500" />
                            )}
                            <span
                              className={cn(
                                'text-lg font-bold',
                                isWaterRising ? 'text-success-500' : 'text-danger-500'
                              )}
                            >
                              {isWaterRising ? '+' : ''}
                              {waterLevelChange}
                            </span>
                            <span className="text-xs text-dark-400">m</span>
                          </div>
                        </div>
                        <div className="bg-dark-700/40 rounded-lg p-3">
                          <p className="text-xs text-dark-400 mb-1.5">沉降热点</p>
                          <div className="flex items-baseline gap-1">
                            <AlertTriangle
                              className={cn(
                                'w-4 h-4',
                                report.hotspotCount > 5 ? 'text-danger-500' : 'text-warning-500'
                              )}
                            />
                            <span
                              className={cn(
                                'text-lg font-bold',
                                report.hotspotCount > 5 ? 'text-danger-500' : 'text-warning-500'
                              )}
                            >
                              {report.hotspotCount}
                            </span>
                            <span className="text-xs text-dark-400">个</span>
                          </div>
                        </div>
                        <div className="bg-dark-700/40 rounded-lg p-3">
                          <p className="text-xs text-dark-400 mb-1.5">合规率</p>
                          <div className="flex items-baseline gap-1">
                            <Shield
                              className={cn(
                                'w-4 h-4',
                                report.complianceRate >= 90
                                  ? 'text-success-500'
                                  : report.complianceRate >= 75
                                  ? 'text-warning-500'
                                  : 'text-danger-500'
                              )}
                            />
                            <span
                              className={cn(
                                'text-lg font-bold',
                                report.complianceRate >= 90
                                  ? 'text-success-500'
                                  : report.complianceRate >= 75
                                  ? 'text-warning-500'
                                  : 'text-danger-500'
                              )}
                            >
                              {report.complianceRate}
                            </span>
                            <span className="text-xs text-dark-400">%</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-4 pt-4 border-t border-dark-700/50">
                        <span className="text-xs text-dark-400">
                          包含 {report.recommendationCount} 条优化建议
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary-400 group-hover:text-primary-300 transition-colors">
                          查看详情
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
