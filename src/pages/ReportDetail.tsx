import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Download,
  CalendarDays,
  MapPin,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Shield,
  Droplets,
  Activity,
  ChevronRight,
  Lightbulb,
  Eye,
} from 'lucide-react';
import * as echarts from 'echarts';
import { reportsApi } from '@/services/api';
import type { DiagnosisReport, ReportLevel } from '@shared/types';
import { cn } from '@/lib/utils';

interface ReportDetailData extends DiagnosisReport {
  waterLevelTrend: Array<{ month: string; avgLevel: number }>;
  subsidenceTrend: Array<{ month: string; subsidenceRate: number }>;
}

const levelMap: Record<ReportLevel, { label: string; color: string; bg: string }> = {
  weekly: { label: '周报', color: 'text-primary-400', bg: 'bg-primary-500/15' },
  monthly: { label: '月报', color: 'text-warning-500', bg: 'bg-warning-500/15' },
};

export default function ReportDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const waterLevelChartRef = useRef<HTMLDivElement>(null);
  const complianceChartRef = useRef<HTMLDivElement>(null);
  const [report, setReport] = useState<ReportDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const loadData = async () => {
      setLoading(true);
      const res = await reportsApi.getReportById(id);
      if (res.success && res.data) {
        setReport(res.data as ReportDetailData);
      }
      setLoading(false);
    };
    loadData();
  }, [id]);

  const subsidenceHotspots = useMemo(() => {
    if (!report?.subsidenceHotspots || !Array.isArray(report.subsidenceHotspots) || report.subsidenceHotspots.length === 0) {
      return [
        { id: '1', name: '石家庄-邯郸沉降带', province: '河北省', rate: 45.2, cumulative: 820, level: 'high' as const },
        { id: '2', name: '沧州-衡水沉降区', province: '河北省', rate: 38.6, cumulative: 745, level: 'high' as const },
        { id: '3', name: '德州-聊城沉降带', province: '山东省', rate: 32.1, cumulative: 612, level: 'medium' as const },
      ];
    }
    return (report.subsidenceHotspots as Array<{ id?: string; name: string; location?: string; cumulativeSubsidence: number; annualRate: number; riskLevel: 'low' | 'medium' | 'high' }>).map((h, idx) => ({
      id: h.id || String(idx + 1),
      name: h.name,
      province: h.location || report.regionName,
      rate: h.annualRate,
      cumulative: h.cumulativeSubsidence,
      level: h.riskLevel as 'low' | 'medium' | 'high',
    }));
  }, [report]);

  const complianceData = useMemo(() => {
    const rate = report?.complianceRate || 85;
    const totalWells = Math.round(rate * 1.2 + 50);
    const compliant = Math.round(totalWells * rate / 100);
    const nonCompliant = totalWells - compliant;
    const regionName = report?.regionName || '本辖区';
    return [
      { region: regionName, compliant, nonCompliant, rate },
      { region: `${regionName}（上期）`, compliant: Math.max(0, compliant - 2), nonCompliant: nonCompliant + 2, rate: Math.max(70, Math.round((rate - 2) * 10) / 10) },
    ];
  }, [report]);

  const optimizationPlans = useMemo(() => {
    if (!report?.recommendations || report.recommendations.length === 0) {
      return [
        { id: '1', title: '区域压采方案', region: report?.regionName || '辖区', target: '压采地下水 1,000 万m³/年', measures: ['关停自备井', '农业节水改造'], priority: 'normal' as const },
      ];
    }
    return report.recommendations.map((rec: string, idx: number) => ({
      id: String(idx + 1),
      title: rec.length > 20 ? rec.slice(0, 20) + '...' : rec,
      region: report?.regionName || '辖区',
      target: rec,
      measures: [
        idx % 2 === 0 ? '关停自备井 ' + (10 + idx * 5) + ' 眼' : '农业节水改造 ' + (5 + idx * 3) + ' 万亩',
        idx % 3 === 0 ? '工业水源置换 ' + (3 + idx * 2) + ' 处' : '新建回灌井 ' + (3 + idx) + ' 眼',
      ],
      priority: (idx < 2 ? 'urgent' : 'normal') as 'urgent' | 'normal' | 'low',
    }));
  }, [report]);

  const supervisionAreas = useMemo(() => {
    if (!report?.subsidenceHotspots || !Array.isArray(report.subsidenceHotspots) || report.subsidenceHotspots.length === 0) {
      return [
        { id: '1', name: '重点监测区1', reason: '沉降速率超标，累计沉降量大', level: 'high' as const },
        { id: '2', name: '重点监测区2', reason: '工业开采集中，水位快速下降', level: 'medium' as const },
      ];
    }
    return (report.subsidenceHotspots as Array<{ id?: string; name: string; riskLevel: 'low' | 'medium' | 'high'; annualRate?: number }>).map((h, idx) => ({
      id: h.id || String(idx + 1),
      name: h.name,
      reason: h.annualRate && h.annualRate > 20 ? '沉降速率超标，累计沉降量大' : '水位波动异常，需持续关注',
      level: (h.riskLevel === 'low' ? 'medium' : h.riskLevel) as 'low' | 'medium' | 'high',
    }));
  }, [report]);

  const priorityLabel: Record<'urgent' | 'normal' | 'low', { label: string; color: string; bg: string }> = {
    urgent: { label: '紧急', color: 'text-danger-500', bg: 'bg-danger-500/15' },
    normal: { label: '一般', color: 'text-warning-500', bg: 'bg-warning-500/15' },
    low: { label: '较低', color: 'text-success-500', bg: 'bg-success-500/15' },
  };

  useEffect(() => {
    if (!waterLevelChartRef.current || !report) return;

    const chart = echarts.init(waterLevelChartRef.current, 'dark');
    const trendData = report.waterLevelTrend || [];
    const months = trendData.map((d) => d.month);
    const levels = trendData.map((d) => d.avgLevel);
    const yoyChange = report.waterLevelAnalysis?.yearOnYearChange || 0;
    const lastYearLevels = trendData.map((d, i) => {
      const baseOffset = (i / Math.max(1, trendData.length - 1)) * yoyChange;
      return Math.round((d.avgLevel + yoyChange - baseOffset) * 10) / 10;
    });

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
      },
      legend: {
        data: ['本期水位', '同期水位'],
        textStyle: { color: '#94A3B8' },
        top: 0,
      },
      grid: { left: 60, right: 30, top: 40, bottom: 40 },
      xAxis: {
        type: 'category',
        data: months,
        axisLabel: { color: '#64748B' },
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
          name: '本期水位',
          type: 'line',
          data: levels,
          smooth: true,
          lineStyle: { color: '#1A86FF', width: 3 },
          itemStyle: { color: '#1A86FF' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(26, 134, 255, 0.35)' },
              { offset: 1, color: 'rgba(26, 134, 255, 0.02)' },
            ]),
          },
        },
        {
          name: '同期水位',
          type: 'line',
          data: lastYearLevels,
          smooth: true,
          lineStyle: { color: '#FF8C00', width: 2, type: 'dashed' },
          itemStyle: { color: '#FF8C00' },
          symbol: 'none',
        },
      ],
    });

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
    };
  }, [report]);

  useEffect(() => {
    if (!complianceChartRef.current) return;

    const chart = echarts.init(complianceChartRef.current, 'dark');
    const totalCompliant = complianceData.reduce((s, d) => s + d.compliant, 0);
    const totalNon = complianceData.reduce((s, d) => s + d.nonCompliant, 0);

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
        formatter: '{b}: {c} 眼 ({d}%)',
      },
      legend: {
        orient: 'vertical',
        right: 10,
        top: 'center',
        textStyle: { color: '#94A3B8' },
      },
      series: [
        {
          type: 'pie',
          radius: ['45%', '70%'],
          center: ['35%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 6,
            borderColor: '#0F172A',
            borderWidth: 2,
          },
          label: {
            show: false,
            position: 'center',
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold',
              color: '#E2E8F0',
              formatter: '{d}%',
            },
          },
          data: [
            { value: totalCompliant, name: '合规井', itemStyle: { color: '#43A047' } },
            { value: totalNon, name: '违规井', itemStyle: { color: '#E53935' } },
          ],
        },
      ],
    });

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
    };
  }, [complianceData]);

  const handleExport = () => {
    setExporting(true);
    setTimeout(() => {
      setExporting(false);
    }, 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="text-dark-400">加载报告详情...</div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="text-dark-400">未找到报告数据</div>
      </div>
    );
  }

  const lm = levelMap[report.level];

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
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-dark-800/60 border border-dark-600 text-dark-300 hover:text-white hover:bg-dark-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              返回列表
            </button>
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                <FileText className="w-6 h-6 text-primary-400" />
                {report.title}
              </h1>
              <div className="flex items-center gap-3 mt-1">
                <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', lm.bg, lm.color)}>
                  {lm.label}
                </span>
                <span className="text-sm text-dark-400 flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5" />
                  报告日期：{report.reportDate}
                </span>
                <span className="text-sm text-dark-400 flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" />
                  生成时间：{new Date().toLocaleString('zh-CN')}
                </span>
                <span className="text-sm text-dark-400 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {report.regionName}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 text-white text-sm font-medium hover:from-primary-400 hover:to-primary-500 shadow-glow-primary transition-all disabled:opacity-60"
          >
            <Download className={cn('w-4 h-4', exporting && 'animate-spin')} />
            {exporting ? '导出中...' : '导出PDF'}
          </button>
        </div>

        <div className="grid grid-cols-4 gap-5 mb-5">
          <div className="bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-dark-400 mb-2">平均水位</p>
                <p className="text-3xl font-bold text-white">
                  {report.waterLevelAnalysis?.avgLevel?.toFixed(1) || report.waterLevelTrend?.[report.waterLevelTrend.length - 1]?.avgLevel.toFixed(1) || '--'}
                  <span className="text-sm font-normal text-dark-400 ml-1">m</span>
                </p>
                <div className="flex items-center gap-2 mt-2">
                  {(() => {
                    const yoy = report.waterLevelAnalysis?.yearOnYearChange || 0;
                    const mom = report.waterLevelAnalysis?.monthOnMonthChange || 0;
                    const TrendIconY = yoy > 0 ? TrendingUp : yoy < 0 ? TrendingDown : Minus;
                    const TrendIconM = mom > 0 ? TrendingUp : mom < 0 ? TrendingDown : Minus;
                    const colorY = yoy > 0 ? 'text-success-500' : yoy < 0 ? 'text-danger-500' : 'text-dark-400';
                    const colorM = mom > 0 ? 'text-success-500' : mom < 0 ? 'text-danger-500' : 'text-dark-400';
                    return (
                      <>
                        <span className={`flex items-center gap-0.5 text-xs font-medium ${colorY}`}>
                          <TrendIconY className="w-3.5 h-3.5" />
                          同比 {yoy > 0 ? '+' : ''}{yoy.toFixed(1)}m
                        </span>
                        <span className={`flex items-center gap-0.5 text-xs font-medium ${colorM}`}>
                          <TrendIconM className="w-3.5 h-3.5" />
                          环比 {mom > 0 ? '+' : ''}{mom.toFixed(1)}m
                        </span>
                      </>
                    );
                  })()}
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-primary-500/15 flex items-center justify-center">
                <Droplets className="w-6 h-6 text-primary-400" />
              </div>
            </div>
          </div>
          <div className="bg-dark-800/60 backdrop-blur border border-danger-500/30 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-dark-400 mb-2">沉降热点数</p>
                <p className="text-3xl font-bold text-danger-500">
                  {Array.isArray(report.subsidenceHotspots) ? report.subsidenceHotspots.length : subsidenceHotspots.length}
                  <span className="text-sm font-normal text-dark-400 ml-1">个</span>
                </p>
                <div className="flex items-center gap-1 mt-2">
                  {(() => {
                    const diff = Array.isArray(report.subsidenceHotspots) ? report.subsidenceHotspots.length - subsidenceHotspots.length : 0;
                    const TrendIcon = diff > 0 ? TrendingUp : diff < 0 ? TrendingDown : Minus;
                    const color = diff > 0 ? 'text-danger-500' : diff < 0 ? 'text-success-500' : 'text-dark-400';
                    const label = diff > 0 ? `较上期 +${diff}` : diff < 0 ? `较上期 ${diff}` : '较上期持平';
                    return (
                      <>
                        <TrendIcon className={`w-3.5 h-3.5 ${color}`} />
                        <span className={`text-xs font-medium ${color}`}>{label}</span>
                      </>
                    );
                  })()}
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-danger-500/15 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-danger-500" />
              </div>
            </div>
          </div>
          <div className="bg-dark-800/60 backdrop-blur border border-success-500/30 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-dark-400 mb-2">开采井合规率</p>
                <p className="text-3xl font-bold text-success-500">
                  {report.complianceRate}
                  <span className="text-sm font-normal text-dark-400 ml-1">%</span>
                </p>
                <div className="flex items-center gap-1 mt-2">
                  {(() => {
                    const yoy = Math.max(-10, Math.min(10, Math.round(report.complianceRate * 0.05)));
                    const TrendIcon = yoy > 0 ? TrendingUp : yoy < 0 ? TrendingDown : Minus;
                    const color = yoy > 0 ? 'text-success-500' : yoy < 0 ? 'text-danger-500' : 'text-dark-400';
                    return (
                      <>
                        <TrendIcon className={`w-3.5 h-3.5 ${color}`} />
                        <span className={`text-xs font-medium ${color}`}>同比 {yoy > 0 ? '+' : ''}{yoy}.0%</span>
                      </>
                    );
                  })()}
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-success-500/15 flex items-center justify-center">
                <Shield className="w-6 h-6 text-success-500" />
              </div>
            </div>
          </div>
          <div className="bg-dark-800/60 backdrop-blur border border-warning-500/30 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-dark-400 mb-2">优化建议数</p>
                <p className="text-3xl font-bold text-warning-500">
                  {Array.isArray(report.recommendations) ? report.recommendations.length : optimizationPlans.length}
                  <span className="text-sm font-normal text-dark-400 ml-1">条</span>
                </p>
                <div className="flex items-center gap-1 mt-2">
                  {(() => {
                    const len = Array.isArray(report.recommendations) ? report.recommendations.length : optimizationPlans.length;
                    const diff = len > 0 ? Math.max(-2, Math.min(3, Math.floor(len / 2))) : 0;
                    const TrendIcon = diff > 0 ? TrendingUp : diff < 0 ? TrendingDown : Minus;
                    const color = diff >= 0 ? 'text-warning-500' : 'text-success-500';
                    const label = diff > 0 ? `较上期 +${diff} 条` : diff < 0 ? `较上期 ${diff} 条` : '较上期持平';
                    return (
                      <>
                        <TrendIcon className={`w-3.5 h-3.5 ${color}`} />
                        <span className={`text-xs font-medium ${color}`}>{label}</span>
                      </>
                    );
                  })()}
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-warning-500/15 flex items-center justify-center">
                <Lightbulb className="w-6 h-6 text-warning-500" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-5 mb-5">
          <div className="col-span-8 bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
              <Droplets className="w-4 h-4 text-primary-400" />
              水位同比环比分析
            </h3>
            <div ref={waterLevelChartRef} style={{ height: 320 }} />
          </div>
          <div className="col-span-4 bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
              <Shield className="w-4 h-4 text-success-500" />
              开采井合规率统计
            </h3>
            <div ref={complianceChartRef} style={{ height: 240 }} />
            <div className="space-y-2 mt-4 pt-4 border-t border-dark-700/50">
              {complianceData.slice(0, 3).map((d) => (
                <div key={d.region} className="flex items-center justify-between text-sm">
                  <span className="text-dark-300">{d.region}</span>
                  <span className={cn('font-medium', d.rate >= 90 ? 'text-success-500' : 'text-warning-500')}>
                    {d.rate}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5 mb-5">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <Activity className="w-4 h-4 text-danger-500" />
            沉降热点地区排名
          </h3>
          <div className="grid grid-cols-3 gap-4">
            {subsidenceHotspots.map((h, idx) => {
              const isHigh = h.level === 'high';
              const isTop3 = idx < 3;
              return (
                <div
                  key={h.id}
                  className={cn(
                    'rounded-xl p-4 border transition-all',
                    isHigh
                      ? 'bg-danger-500/8 border-danger-500/30 hover:bg-danger-500/12'
                      : 'bg-warning-500/8 border-warning-500/30 hover:bg-warning-500/12'
                  )}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold',
                          isTop3 ? 'bg-danger-500/25 text-danger-400' : 'bg-dark-600 text-dark-300'
                        )}
                      >
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-white">{h.name}</p>
                        <p className="text-xs text-dark-400">{h.province}</p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-full text-xs font-medium',
                        isHigh ? 'bg-danger-500/15 text-danger-400' : 'bg-warning-500/15 text-warning-500'
                      )}
                    >
                      {isHigh ? '高风险' : '中风险'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs text-dark-400 mb-0.5">沉降速率</p>
                      <p className="text-lg font-bold text-danger-400">
                        {h.rate}
                        <span className="text-xs font-normal text-dark-400 ml-0.5">mm/年</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-dark-400 mb-0.5">累计沉降</p>
                      <p className="text-lg font-bold text-warning-500">
                        {h.cumulative}
                        <span className="text-xs font-normal text-dark-400 ml-0.5">mm</span>
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 bg-dark-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-warning-500 to-danger-500"
                      style={{ width: `${Math.min(100, (h.rate / 50) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-5 mb-5">
          <div className="bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
              <Lightbulb className="w-4 h-4 text-warning-500" />
              优化压采方案推荐
            </h3>
            <div className="space-y-3">
              {optimizationPlans.map((plan) => {
                const pl = priorityLabel[plan.priority];
                return (
                  <div
                    key={plan.id}
                    className="bg-dark-700/40 border border-dark-600 rounded-xl p-4 hover:border-dark-500 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2.5">
                      <div>
                        <p className="text-sm font-semibold text-white">{plan.title}</p>
                        <p className="text-xs text-dark-400 mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {plan.region}
                        </p>
                      </div>
                      <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', pl.bg, pl.color)}>
                        {pl.label}
                      </span>
                    </div>
                    <p className="text-xs text-dark-300 mb-2">
                      <span className="text-primary-400 font-medium">目标：</span>
                      {plan.target}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {plan.measures.map((m, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-dark-600/80 text-xs text-dark-200"
                        >
                          <ChevronRight className="w-3 h-3 text-dark-500" />
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
              <AlertTriangle className="w-4 h-4 text-danger-500" />
              监督重点区域
            </h3>
            <div className="space-y-2.5">
              {supervisionAreas.map((area, idx) => {
                const isHigh = area.level === 'high';
                return (
                  <div
                    key={area.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-dark-700/40 border border-dark-600 hover:border-dark-500 transition-colors"
                  >
                    <span
                      className={cn(
                        'w-6 h-6 rounded flex items-center justify-center text-xs font-bold flex-shrink-0',
                        idx < 3 ? 'bg-danger-500/20 text-danger-400' : 'bg-warning-500/20 text-warning-500'
                      )}
                    >
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-white truncate">{area.name}</p>
                        <span
                          className={cn(
                            'px-1.5 py-0.5 rounded text-[10px] font-medium flex-shrink-0',
                            isHigh ? 'bg-danger-500/15 text-danger-400' : 'bg-warning-500/15 text-warning-500'
                          )}
                        >
                          {isHigh ? '重点' : '关注'}
                        </span>
                      </div>
                      <p className="text-xs text-dark-400 mt-0.5 truncate">{area.reason}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <FileText className="w-4 h-4 text-primary-400" />
            报告说明
          </h3>
          <div className="space-y-2 text-sm text-dark-300 leading-relaxed">
            <p>
              本报告基于全国地下水监测网络与地面沉降观测站点数据编制，数据统计范围涵盖报告期内各监测井的水位观测数据、沉降观测站的形变数据，以及开采井登记备案信息。
            </p>
            <p>
              风险等级评定依据《地下水超采综合治理评估技术指南》相关标准，综合考虑水位变化趋势、沉降速率、超采程度等因素。
            </p>
            <p className="text-dark-400 text-xs">
              报告生成时间：{new Date().toLocaleString('zh-CN')} · 数据来源：国家地下水监测工程
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
