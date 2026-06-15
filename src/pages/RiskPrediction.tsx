import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  AlertTriangle,
  Shield,
  MapPin,
  ArrowLeft,
  Droplets,
  Activity,
  Info,
  ChevronRight,
} from 'lucide-react';
import * as echarts from 'echarts';
import { plansApi } from '@/services/api';
import type { RiskLevel } from '@shared/types';
import { cn } from '@/lib/utils';

interface Prediction {
  planId: string;
  planTitle: string;
  predictions: Array<{
    districtCode: string;
    districtName: string;
    plannedVolume: number;
    redLineVolume: number;
    overVolume: number;
    overRatio: number;
    overallRisk: RiskLevel;
    monthlyPredictions: Array<{
      month: number;
      riskScore: number;
      riskLevel: RiskLevel;
      predictedWaterLevel: number;
      predictedSubsidence: number;
    }>;
    recommendations: {
      pumpingReductionTarget: number;
      suggestedRechargeWells: number;
      priority: 'urgent' | 'normal' | 'low';
    };
  }>;
  summary: {
    totalDistricts: number;
    highRiskCount: number;
    mediumRiskCount: number;
    lowRiskCount: number;
    totalOverVolume: number;
    totalReductionTarget: number;
    totalRechargeWells: number;
  };
}

interface RechargeWell {
  id: string;
  name: string;
  district: string;
  longitude: number;
  latitude: number;
  reason: string;
  expectedEffect: string;
  priority: 'urgent' | 'normal' | 'low';
}

const riskColorMap: Record<RiskLevel, { label: string; color: string; bg: string }> = {
  low: { label: '低风险', color: 'text-success-500', bg: 'bg-success-500/15' },
  medium: { label: '中风险', color: 'text-warning-500', bg: 'bg-warning-500/15' },
  high: { label: '高风险', color: 'text-danger-500', bg: 'bg-danger-500/15' },
};

const priorityMap: Record<'urgent' | 'normal' | 'low', { label: string; color: string; bg: string }> = {
  urgent: { label: '紧急', color: 'text-danger-500', bg: 'bg-danger-500/15' },
  normal: { label: '一般', color: 'text-warning-500', bg: 'bg-warning-500/15' },
  low: { label: '较低', color: 'text-success-500', bg: 'bg-success-500/15' },
};

export default function RiskPrediction() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const chartRef = useRef<HTMLDivElement>(null);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const loadData = async () => {
      setLoading(true);
      const res = await plansApi.getPrediction(id);
      if (res.success && res.data) {
        setPrediction(res.data as Prediction);
        if ((res.data as Prediction).predictions.length > 0) {
          setSelectedDistrict((res.data as Prediction).predictions[0].districtCode);
        }
      }
      setLoading(false);
    };
    loadData();
  }, [id]);

  const selectedPrediction = useMemo(() => {
    if (!prediction || !selectedDistrict) return null;
    return prediction.predictions.find((p) => p.districtCode === selectedDistrict) || null;
  }, [prediction, selectedDistrict]);

  const rechargeWells = useMemo<RechargeWell[]>(() => {
    if (!prediction) return [];
    const wells: RechargeWell[] = [];
    prediction.predictions.forEach((p, idx) => {
      if (p.recommendations.suggestedRechargeWells > 0) {
        for (let i = 0; i < Math.min(p.recommendations.suggestedRechargeWells, 2); i++) {
          wells.push({
            id: `rw-${p.districtCode}-${i}`,
            name: `${p.districtName}回灌${i + 1}号井`,
            district: p.districtName,
            longitude: 114 + idx * 0.5 + Math.random() * 0.3,
            latitude: 36 + idx * 0.3 + Math.random() * 0.2,
            reason:
              p.overallRisk === 'high'
                ? '该区域超采严重，水位持续下降，需紧急回灌补充地下水'
                : p.overallRisk === 'medium'
                ? '该区域存在超采风险，建议补充回灌以维持水位稳定'
                : '该区域水位略有下降，预防性回灌可降低未来风险',
            expectedEffect: `预计可使该区域地下水位回升 ${(Math.random() * 3 + 1).toFixed(1)}-${(Math.random() * 3 + 3).toFixed(1)} 米，年减少沉降 ${(Math.random() * 10 + 5).toFixed(0)}mm`,
            priority: p.recommendations.priority,
          });
        }
      }
    });
    return wells;
  }, [prediction]);

  useEffect(() => {
    if (!chartRef.current || !selectedPrediction) return;

    const chart = echarts.init(chartRef.current, 'dark');
    const months = selectedPrediction.monthlyPredictions.map((m) => `${m.month}月`);
    const riskScores = selectedPrediction.monthlyPredictions.map((m) => m.riskScore);
    const avgRisk = riskScores.reduce((a, b) => a + b, 0) / riskScores.length;
    const plannedMonthly = selectedPrediction.plannedVolume / 12;
    const redLineMonthly = selectedPrediction.redLineVolume / 12;

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
        axisPointer: { type: 'cross', crossStyle: { color: '#64748B' } },
      },
      legend: {
        data: ['计划开采量', '开采红线', '风险得分'],
        textStyle: { color: '#94A3B8' },
        top: 0,
      },
      grid: { left: 60, right: 60, top: 40, bottom: 50 },
      xAxis: {
        type: 'category',
        data: months,
        axisLabel: { color: '#64748B' },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: [
        {
          type: 'value',
          name: '开采量 (万m³)',
          nameTextStyle: { color: '#64748B' },
          axisLabel: { color: '#64748B' },
          splitLine: { lineStyle: { color: '#1E293B' } },
        },
        {
          type: 'value',
          name: '风险等级',
          nameTextStyle: { color: '#64748B' },
          axisLabel: { color: '#64748B' },
          splitLine: { show: false },
          min: 0,
          max: 100,
        },
      ],
      series: [
        {
          name: '计划开采量',
          type: 'bar',
          data: new Array(12).fill(plannedMonthly.toFixed(1)),
          barWidth: 18,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#1A86FF' },
              { offset: 1, color: '#0052A3' },
            ]),
            borderRadius: [4, 4, 0, 0],
          },
        },
        {
          name: '开采红线',
          type: 'line',
          data: new Array(12).fill(redLineMonthly.toFixed(1)),
          lineStyle: { color: '#E53935', width: 2, type: 'dashed' },
          itemStyle: { color: '#E53935' },
          symbol: 'none',
          markLine: {
            silent: true,
            symbol: 'none',
            label: {
              formatter: '红线阈值',
              color: '#E53935',
              position: 'end',
            },
            lineStyle: { color: '#E53935', width: 2, type: 'dashed' },
            data: [{ yAxis: redLineMonthly }],
          },
        },
        {
          name: '风险得分',
          type: 'line',
          yAxisIndex: 1,
          data: riskScores,
          smooth: true,
          lineStyle: {
            color: avgRisk > 60 ? '#E53935' : avgRisk > 35 ? '#FF8C00' : '#43A047',
            width: 3,
          },
          itemStyle: {
            color: (params: { value: number }) =>
              params.value > 60 ? '#E53935' : params.value > 35 ? '#FF8C00' : '#43A047',
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              {
                offset: 0,
                color:
                  avgRisk > 60
                    ? 'rgba(229, 57, 53, 0.35)'
                    : avgRisk > 35
                    ? 'rgba(255, 140, 0, 0.35)'
                    : 'rgba(67, 160, 71, 0.35)',
              },
              { offset: 1, color: 'rgba(0, 0, 0, 0)' },
            ]),
          },
        },
      ],
    });

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
    };
  }, [selectedPrediction]);

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="text-dark-400">加载风险预测数据...</div>
      </div>
    );
  }

  if (!prediction) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="text-dark-400">未找到预测数据</div>
      </div>
    );
  }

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
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-dark-800/60 border border-dark-600 text-dark-300 hover:text-white hover:bg-dark-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            返回
          </button>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Activity className="w-6 h-6 text-primary-400" />
              风险预测分析
            </h1>
            <p className="text-sm text-dark-400 mt-1">
              {prediction.planTitle} · {new Date().getFullYear()}年度
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-5 mb-5">
          <div className="bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-dark-400 mb-2">总分区数</p>
                <p className="text-3xl font-bold text-white">
                  {prediction.summary.totalDistricts}
                  <span className="text-sm font-normal text-dark-400 ml-1">个</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-primary-500/15 flex items-center justify-center">
                <MapPin className="w-6 h-6 text-primary-400" />
              </div>
            </div>
          </div>
          <div className="bg-dark-800/60 backdrop-blur border border-danger-500/30 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-dark-400 mb-2">高风险分区</p>
                <p className="text-3xl font-bold text-danger-500">
                  {prediction.summary.highRiskCount}
                  <span className="text-sm font-normal text-dark-400 ml-1">个</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-danger-500/15 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-danger-500" />
              </div>
            </div>
          </div>
          <div className="bg-dark-800/60 backdrop-blur border border-warning-500/30 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-dark-400 mb-2">推荐压采总量</p>
                <p className="text-3xl font-bold text-warning-500">
                  {prediction.summary.totalReductionTarget.toLocaleString()}
                  <span className="text-sm font-normal text-dark-400 ml-1">万m³</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-warning-500/15 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-warning-500" />
              </div>
            </div>
          </div>
          <div className="bg-dark-800/60 backdrop-blur border border-success-500/30 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-dark-400 mb-2">推荐回灌井位</p>
                <p className="text-3xl font-bold text-success-500">
                  {prediction.summary.totalRechargeWells}
                  <span className="text-sm font-normal text-dark-400 ml-1">眼</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-success-500/15 flex items-center justify-center">
                <Droplets className="w-6 h-6 text-success-500" />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary-400" />
              未来12个月超采风险预测
            </h3>
            <div className="flex items-center gap-2">
              {prediction.predictions.map((p) => (
                <button
                  key={p.districtCode}
                  onClick={() => setSelectedDistrict(p.districtCode)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                    selectedDistrict === p.districtCode
                      ? 'bg-primary-500/20 text-primary-400 border border-primary-500/40'
                      : 'bg-dark-700 text-dark-300 border border-dark-600 hover:text-white hover:bg-dark-600'
                  )}
                >
                  {p.districtName}
                </button>
              ))}
            </div>
          </div>
          <div ref={chartRef} style={{ height: 360 }} />
        </div>

        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-7 bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
              <Shield className="w-4 h-4 text-warning-500" />
              压采推荐方案
            </h3>
            <div className="border border-dark-600 rounded-xl overflow-hidden">
              <table className="w-full">
                <thead className="bg-dark-700/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-dark-200">分区</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-dark-200">计划开采量(万m³)</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-dark-200">红线量(万m³)</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-dark-200">推荐压采量(万m³)</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-dark-200 w-32">风险等级变化</th>
                  </tr>
                </thead>
                <tbody>
                  {prediction.predictions.map((p) => {
                    const rc = riskColorMap[p.overallRisk];
                    const newRisk: RiskLevel =
                      p.recommendations.pumpingReductionTarget > 0 ? 'low' : p.overallRisk;
                    const newRc = riskColorMap[newRisk];
                    return (
                      <tr key={p.districtCode} className="border-t border-dark-700/50">
                        <td className="px-4 py-3 text-sm text-dark-200">{p.districtName}</td>
                        <td className="px-4 py-3 text-sm text-dark-200 text-right">
                          {p.plannedVolume.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-sm text-danger-400 text-right">
                          {p.redLineVolume.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-sm text-warning-500 text-right font-medium">
                          {p.recommendations.pumpingReductionTarget > 0
                            ? `-${p.recommendations.pumpingReductionTarget.toLocaleString()}`
                            : '-'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <span className={cn('px-2 py-0.5 rounded text-xs font-medium', rc.bg, rc.color)}>
                              {rc.label}
                            </span>
                            {p.recommendations.pumpingReductionTarget > 0 && (
                              <>
                                <ChevronRight className="w-3 h-3 text-dark-500" />
                                <span className={cn('px-2 py-0.5 rounded text-xs font-medium', newRc.bg, newRc.color)}>
                                  {newRc.label}
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="col-span-5 bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
              <Droplets className="w-4 h-4 text-success-500" />
              回灌井位推荐
            </h3>
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {rechargeWells.length === 0 ? (
                <div className="py-10 text-center text-dark-400 text-sm">暂无推荐回灌井位</div>
              ) : (
                rechargeWells.map((well) => {
                  const pm = priorityMap[well.priority];
                  return (
                    <div
                      key={well.id}
                      className="bg-dark-700/40 border border-dark-600 rounded-xl p-4 hover:border-dark-500 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-success-500/15 flex items-center justify-center">
                            <Droplets className="w-4 h-4 text-success-500" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-white">{well.name}</p>
                            <p className="text-xs text-dark-400">{well.district}</p>
                          </div>
                        </div>
                        <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', pm.bg, pm.color)}>
                          {pm.label}
                        </span>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-start gap-2">
                          <Info className="w-3.5 h-3.5 text-primary-400 mt-0.5 flex-shrink-0" />
                          <p className="text-dark-300 leading-relaxed">{well.reason}</p>
                        </div>
                        <div className="flex items-start gap-2">
                          <TrendingUp className="w-3.5 h-3.5 text-success-500 mt-0.5 flex-shrink-0" />
                          <p className="text-dark-300 leading-relaxed">
                            <span className="text-success-500 font-medium">预期效果：</span>
                            {well.expectedEffect}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
