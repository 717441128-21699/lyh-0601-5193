import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Droplets,
  Thermometer,
  Activity,
  FlaskConical,
  ChevronUp,
  ChevronDown,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Calendar,
  User,
  Phone,
  Info,
} from 'lucide-react';
import * as echarts from 'echarts';
import { monitoringWells, waterLevelRecords } from '@/mock';
import type { MonitoringWell as MockWell, WaterLevelRecord } from '@/mock';
import { cn } from '@/lib/utils';

type ChartType = 'waterLevel' | 'temperature' | 'conductivity' | 'ph';

export default function MonitoringDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const levelRef = useRef<HTMLDivElement>(null);
  const tempRef = useRef<HTMLDivElement>(null);
  const condRef = useRef<HTMLDivElement>(null);
  const phRef = useRef<HTMLDivElement>(null);

  const well = useMemo<MockWell | undefined>(() => {
    return monitoringWells.find((w) => w.id === id);
  }, [id]);

  const records = useMemo<WaterLevelRecord[]>(() => {
    if (!well) return [];
    return waterLevelRecords
      .filter((r) => r.wellId === well.id)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [well]);

  const latestRecord = records[records.length - 1];
  const prevRecord = records[records.length - 2];

  const stats = useMemo(() => {
    if (records.length === 0) return null;
    const last30 = records.slice(-30);
    const prev30 = records.slice(-60, -30);

    const avg = (arr: WaterLevelRecord[], key: keyof WaterLevelRecord) => {
      if (arr.length === 0) return 0;
      const sum = arr.reduce((s, r) => s + (r[key] as number), 0);
      return sum / arr.length;
    };

    return {
      waterLevel: {
        current: latestRecord?.waterLevel ?? 0,
        avg30: avg(last30, 'waterLevel'),
        prev30: avg(prev30, 'waterLevel'),
      },
      temperature: {
        current: latestRecord?.temperature ?? 0,
        avg30: avg(last30, 'temperature'),
        prev30: avg(prev30, 'temperature'),
      },
      conductivity: {
        current: latestRecord?.conductivity ?? 0,
        avg30: avg(last30, 'conductivity'),
        prev30: avg(prev30, 'conductivity'),
      },
      ph: {
        current: latestRecord?.ph ?? 0,
        avg30: avg(last30, 'ph'),
        prev30: avg(prev30, 'ph'),
      },
    };
  }, [records, latestRecord]);

  const anomalies = useMemo(() => {
    if (!well) return [];
    return records
      .map((r, idx) => {
        const prev = records[idx - 1];
        if (!prev) return null;
        const levelDiff = Math.abs(r.waterLevel - prev.waterLevel);
        const tempDiff = Math.abs(r.temperature - prev.temperature);
        const anomalies: string[] = [];
        if (levelDiff > 2) anomalies.push(`水位异常波动 (${levelDiff.toFixed(2)}m)`);
        if (r.waterLevel < well.warningThreshold) anomalies.push(`水位低于预警阈值`);
        if (tempDiff > 3) anomalies.push(`水温异常变化 (${tempDiff.toFixed(1)}°C)`);
        if (r.ph < 6.5 || r.ph > 8.5) anomalies.push(`pH值异常 (${r.ph.toFixed(2)})`);
        if (anomalies.length === 0) return null;
        return { record: r, anomalies };
      })
      .filter(Boolean) as { record: WaterLevelRecord; anomalies: string[] }[];
  }, [well, records]);

  const yoYStats = useMemo(() => {
    if (!stats) return null;
    const calcChange = (current: number, prev: number) => {
      if (prev === 0) return 0;
      return ((current - prev) / prev) * 100;
    };
    return {
      waterLevel: calcChange(stats.waterLevel.avg30, stats.waterLevel.prev30),
      temperature: calcChange(stats.temperature.avg30, stats.temperature.prev30),
      conductivity: calcChange(stats.conductivity.avg30, stats.conductivity.prev30),
      ph: calcChange(stats.ph.avg30, stats.ph.prev30),
    };
  }, [stats]);

  useEffect(() => {
    if (!levelRef.current || records.length === 0) return;

    const chart = echarts.init(levelRef.current, 'dark');
    const dates = records.map((r) => r.date);
    const levels = records.map((r) => r.waterLevel);

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
      },
      legend: {
        data: ['水位', '预警阈值'],
        textStyle: { color: '#94A3B8' },
        top: 0,
      },
      grid: { left: 60, right: 30, top: 40, bottom: 50 },
      xAxis: {
        type: 'category',
        data: dates,
        boundaryGap: false,
        axisLabel: {
          color: '#64748B',
          formatter: (value: string) => value.slice(5),
          interval: 6,
        },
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
          name: '水位',
          type: 'line',
          data: levels,
          smooth: true,
          lineStyle: { color: '#1A86FF', width: 2.5 },
          itemStyle: { color: '#1A86FF' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(26, 134, 255, 0.35)' },
              { offset: 1, color: 'rgba(26, 134, 255, 0.02)' },
            ]),
          },
          markPoint: {
            symbol: 'pin',
            symbolSize: 40,
            data: anomalies.slice(0, 3).map((a) => ({
              coord: [a.record.date, a.record.waterLevel],
              value: '异常',
              itemStyle: { color: '#E53935' },
            })),
          },
        },
        {
          name: '预警阈值',
          type: 'line',
          data: dates.map(() => well?.warningThreshold ?? 0),
          lineStyle: { color: '#E53935', type: 'dashed', width: 2 },
          itemStyle: { color: '#E53935' },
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
  }, [records, well, anomalies]);

  useEffect(() => {
    if (!tempRef.current || records.length === 0) return;

    const chart = echarts.init(tempRef.current, 'dark');
    const dates = records.map((r) => r.date);
    const temps = records.map((r) => r.temperature);

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
      },
      grid: { left: 50, right: 20, top: 20, bottom: 40 },
      xAxis: {
        type: 'category',
        data: dates,
        boundaryGap: false,
        axisLabel: { color: '#64748B', formatter: (v: string) => v.slice(5), interval: 10 },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: {
        type: 'value',
        name: '°C',
        nameTextStyle: { color: '#64748B' },
        axisLabel: { color: '#64748B' },
        splitLine: { lineStyle: { color: '#1E293B' } },
      },
      series: [
        {
          type: 'line',
          data: temps,
          smooth: true,
          lineStyle: { color: '#FF8C00', width: 2 },
          itemStyle: { color: '#FF8C00' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(255, 140, 0, 0.25)' },
              { offset: 1, color: 'rgba(255, 140, 0, 0.02)' },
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
  }, [records]);

  useEffect(() => {
    if (!condRef.current || records.length === 0) return;

    const chart = echarts.init(condRef.current, 'dark');
    const dates = records.map((r) => r.date);
    const conds = records.map((r) => r.conductivity);

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
      },
      grid: { left: 50, right: 20, top: 20, bottom: 40 },
      xAxis: {
        type: 'category',
        data: dates,
        boundaryGap: false,
        axisLabel: { color: '#64748B', formatter: (v: string) => v.slice(5), interval: 10 },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: {
        type: 'value',
        name: 'μS/cm',
        nameTextStyle: { color: '#64748B' },
        axisLabel: { color: '#64748B' },
        splitLine: { lineStyle: { color: '#1E293B' } },
      },
      series: [
        {
          type: 'line',
          data: conds,
          smooth: true,
          lineStyle: { color: '#8B5CF6', width: 2 },
          itemStyle: { color: '#8B5CF6' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(139, 92, 246, 0.25)' },
              { offset: 1, color: 'rgba(139, 92, 246, 0.02)' },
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
  }, [records]);

  useEffect(() => {
    if (!phRef.current || records.length === 0) return;

    const chart = echarts.init(phRef.current, 'dark');
    const dates = records.map((r) => r.date);
    const phs = records.map((r) => r.ph);

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
      },
      grid: { left: 50, right: 20, top: 20, bottom: 40 },
      xAxis: {
        type: 'category',
        data: dates,
        boundaryGap: false,
        axisLabel: { color: '#64748B', formatter: (v: string) => v.slice(5), interval: 10 },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: {
        type: 'value',
        name: 'pH',
        nameTextStyle: { color: '#64748B' },
        min: 6,
        max: 9,
        axisLabel: { color: '#64748B' },
        splitLine: { lineStyle: { color: '#1E293B' } },
      },
      series: [
        {
          type: 'line',
          data: phs,
          smooth: true,
          lineStyle: { color: '#10B981', width: 2 },
          itemStyle: { color: '#10B981' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(16, 185, 129, 0.25)' },
              { offset: 1, color: 'rgba(16, 185, 129, 0.02)' },
            ]),
          },
          markArea: {
            silent: true,
            data: [
              [
                { yAxis: 6.5, itemStyle: { color: 'rgba(229, 57, 53, 0.08)' } },
                { yAxis: 8.5 },
              ],
            ],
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
  }, [records]);

  const renderTrendIcon = (change: number) => {
    if (Math.abs(change) < 0.5) return <Minus className="w-4 h-4 text-dark-400" />;
    if (change > 0) return <TrendingUp className="w-4 h-4 text-danger-400" />;
    return <TrendingDown className="w-4 h-4 text-success-500" />;
  };

  if (!well) {
    return (
      <div className="min-h-screen tech-bg flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-dark-500 mx-auto mb-4" />
          <p className="text-dark-300 mb-4">未找到该监测井</p>
          <button
            onClick={() => navigate('/monitoring-data')}
            className="px-4 py-2 bg-primary-500/20 border border-primary-500/40 rounded-lg text-primary-400 hover:bg-primary-500/30 transition-all"
          >
            返回监测数据列表
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen tech-bg">
      <div className="relative z-10 p-6 space-y-5">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/monitoring-data')}
            className="p-2 rounded-lg text-dark-400 hover:text-white hover:bg-dark-700 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-white">{well.name}</h1>
              <span className={cn(
                'px-2 py-0.5 rounded text-xs font-medium',
                well.status === '正常' && 'bg-success-500/15 text-success-500',
                well.status === '维护中' && 'bg-warning-500/15 text-warning-500',
                well.status === '停用' && 'bg-danger-500/15 text-danger-400',
              )}>
                {well.status}
              </span>
            </div>
            <p className="text-sm text-dark-400 mt-0.5">{well.code}</p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4">
          <div className="card glow-border-primary/60">
            <div className="flex items-center gap-2 mb-2">
              <Droplets className="w-4 h-4 text-primary-400" />
              <span className="text-sm text-dark-400">当前水位</span>
            </div>
            <div className="flex items-end justify-between">
              <p className="text-2xl font-bold text-white font-mono">
                {stats?.waterLevel.current.toFixed(2)}<span className="text-sm text-dark-400 font-normal ml-0.5">m</span>
              </p>
              <div className="flex items-center gap-1">
                {yoYStats && renderTrendIcon(yoYStats.waterLevel)}
                <span className={cn(
                  'text-xs font-mono',
                  yoYStats && yoYStats.waterLevel > 0 ? 'text-danger-400' : yoYStats && yoYStats.waterLevel < 0 ? 'text-success-500' : 'text-dark-400'
                )}>
                  {yoYStats ? (yoYStats.waterLevel > 0 ? '+' : '') + yoYStats.waterLevel.toFixed(2) + '%' : '-'}
                </span>
              </div>
            </div>
            <p className="text-xs text-dark-400 mt-2">环比上月</p>
          </div>

          <div className="card glow-border-warning/60">
            <div className="flex items-center gap-2 mb-2">
              <Thermometer className="w-4 h-4 text-warning-500" />
              <span className="text-sm text-dark-400">水温</span>
            </div>
            <div className="flex items-end justify-between">
              <p className="text-2xl font-bold text-white font-mono">
                {stats?.temperature.current.toFixed(1)}<span className="text-sm text-dark-400 font-normal ml-0.5">°C</span>
              </p>
              <div className="flex items-center gap-1">
                {yoYStats && renderTrendIcon(yoYStats.temperature)}
                <span className={cn(
                  'text-xs font-mono',
                  yoYStats && yoYStats.temperature > 0 ? 'text-danger-400' : yoYStats && yoYStats.temperature < 0 ? 'text-success-500' : 'text-dark-400'
                )}>
                  {yoYStats ? (yoYStats.temperature > 0 ? '+' : '') + yoYStats.temperature.toFixed(2) + '%' : '-'}
                </span>
              </div>
            </div>
            <p className="text-xs text-dark-400 mt-2">环比上月</p>
          </div>

          <div className="card">
            <div className="flex items-center gap-2 mb-2">
              <FlaskConical className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-dark-400">电导率</span>
            </div>
            <div className="flex items-end justify-between">
              <p className="text-2xl font-bold text-white font-mono">
                {stats?.conductivity.current.toFixed(0)}<span className="text-sm text-dark-400 font-normal ml-0.5">μS/cm</span>
              </p>
              <div className="flex items-center gap-1">
                {yoYStats && renderTrendIcon(yoYStats.conductivity)}
                <span className={cn(
                  'text-xs font-mono',
                  yoYStats && yoYStats.conductivity > 0 ? 'text-danger-400' : yoYStats && yoYStats.conductivity < 0 ? 'text-success-500' : 'text-dark-400'
                )}>
                  {yoYStats ? (yoYStats.conductivity > 0 ? '+' : '') + yoYStats.conductivity.toFixed(2) + '%' : '-'}
                </span>
              </div>
            </div>
            <p className="text-xs text-dark-400 mt-2">环比上月</p>
          </div>

          <div className="card">
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-4 h-4 text-success-500" />
              <span className="text-sm text-dark-400">pH值</span>
            </div>
            <div className="flex items-end justify-between">
              <p className="text-2xl font-bold text-white font-mono">
                {stats?.ph.current.toFixed(2)}
              </p>
              <div className="flex items-center gap-1">
                {yoYStats && renderTrendIcon(yoYStats.ph)}
                <span className={cn(
                  'text-xs font-mono',
                  yoYStats && yoYStats.ph > 0 ? 'text-danger-400' : yoYStats && yoYStats.ph < 0 ? 'text-success-500' : 'text-dark-400'
                )}>
                  {yoYStats ? (yoYStats.ph > 0 ? '+' : '') + yoYStats.ph.toFixed(2) + '%' : '-'}
                </span>
              </div>
            </div>
            <p className="text-xs text-dark-400 mt-2">正常范围 6.5 ~ 8.5</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-5">
          <div className="col-span-2 space-y-5">
            <div className="glow-border p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-primary-400" />
                  90天水位趋势
                </h3>
                <span className="text-xs text-dark-400">数据点: {records.length}</span>
              </div>
              <div ref={levelRef} style={{ height: 300 }} />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="glow-border p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Thermometer className="w-4 h-4 text-warning-500" />
                  <span className="text-sm font-medium text-white">水温趋势</span>
                </div>
                <div ref={tempRef} style={{ height: 180 }} />
              </div>
              <div className="glow-border p-4">
                <div className="flex items-center gap-2 mb-3">
                  <FlaskConical className="w-4 h-4 text-purple-400" />
                  <span className="text-sm font-medium text-white">电导率趋势</span>
                </div>
                <div ref={condRef} style={{ height: 180 }} />
              </div>
              <div className="glow-border p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Activity className="w-4 h-4 text-success-500" />
                  <span className="text-sm font-medium text-white">pH值趋势</span>
                </div>
                <div ref={phRef} style={{ height: 180 }} />
              </div>
            </div>

            {anomalies.length > 0 && (
              <div className="glow-border-danger p-5">
                <h3 className="text-sm font-semibold text-danger-400 flex items-center gap-2 mb-4">
                  <AlertTriangle className="w-4 h-4" />
                  异常值标注 ({anomalies.length}条)
                </h3>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                  {anomalies.slice(-10).reverse().map((a, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3 bg-danger-500/5 border border-danger-500/20 rounded-lg">
                      <AlertTriangle className="w-4 h-4 text-danger-400 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-white font-medium">{a.record.date}</span>
                          <span className="text-xs text-dark-400 font-mono">
                            水位 {a.record.waterLevel.toFixed(2)}m · 水温 {a.record.temperature.toFixed(1)}°C · pH {a.record.ph.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {a.anomalies.map((anom, i) => (
                            <span key={i} className="text-xs px-2 py-0.5 rounded bg-danger-500/15 text-danger-400">
                              {anom}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div className="glow-border p-5">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
                <Info className="w-4 h-4 text-primary-400" />
                监测井信息
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-primary-400 mt-0.5" />
                  <div>
                    <p className="text-dark-400 text-xs">位置</p>
                    <p className="text-white">{well.province} {well.city} {well.district}</p>
                    <p className="text-dark-300 text-xs mt-0.5">{well.address}</p>
                    <p className="text-dark-400 text-xs mt-0.5 font-mono">
                      {well.longitude.toFixed(4)}°E, {well.latitude.toFixed(4)}°N
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-dark-600/50">
                  <div>
                    <p className="text-dark-400 text-xs">含水层类型</p>
                    <p className="text-white mt-0.5">{well.aquiferType}</p>
                  </div>
                  <div>
                    <p className="text-dark-400 text-xs">井深</p>
                    <p className="text-white mt-0.5 font-mono">{well.depth}m</p>
                  </div>
                  <div>
                    <p className="text-dark-400 text-xs">水位范围</p>
                    <p className="text-white mt-0.5 font-mono">{well.waterLevelMin}~{well.waterLevelMax}m</p>
                  </div>
                  <div>
                    <p className="text-dark-400 text-xs">预警阈值</p>
                    <p className="text-danger-400 mt-0.5 font-mono">{well.warningThreshold}m</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-dark-600/50">
                  <Calendar className="w-4 h-4 text-dark-400" />
                  <div>
                    <p className="text-dark-400 text-xs">建设日期</p>
                    <p className="text-white">{well.constructionDate}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-dark-600/50">
                  <User className="w-4 h-4 text-dark-400" />
                  <div>
                    <p className="text-dark-400 text-xs">负责人</p>
                    <p className="text-white">{well.manager}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-dark-600/50">
                  <Phone className="w-4 h-4 text-dark-400" />
                  <div>
                    <p className="text-dark-400 text-xs">联系电话</p>
                    <p className="text-white font-mono">{well.phone}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="glow-border p-5">
              <h3 className="text-sm font-semibold text-white mb-4">数据对比分析</h3>
              <div className="space-y-3">
                {[
                  { label: '水位', current: stats?.waterLevel.avg30 ?? 0, prev: stats?.waterLevel.prev30 ?? 0, unit: 'm' },
                  { label: '水温', current: stats?.temperature.avg30 ?? 0, prev: stats?.temperature.prev30 ?? 0, unit: '°C' },
                  { label: '电导率', current: stats?.conductivity.avg30 ?? 0, prev: stats?.conductivity.prev30 ?? 0, unit: 'μS/cm' },
                  { label: 'pH', current: stats?.ph.avg30 ?? 0, prev: stats?.ph.prev30 ?? 0, unit: '' },
                ].map((item) => {
                  const diff = item.current - item.prev;
                  const pct = item.prev !== 0 ? (diff / item.prev) * 100 : 0;
                  return (
                    <div key={item.label} className="p-3 bg-dark-700/30 rounded-lg border border-dark-600/50">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-dark-300">{item.label} (近30天均值)</span>
                        <div className="flex items-center gap-1">
                          {renderTrendIcon(pct)}
                          <span className={cn(
                            'text-xs font-mono',
                            pct > 0 ? 'text-danger-400' : pct < 0 ? 'text-success-500' : 'text-dark-400'
                          )}>
                            {pct !== 0 ? (pct > 0 ? '+' : '') + pct.toFixed(2) + '%' : '持平'}
                          </span>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <p className="text-dark-400">当期</p>
                          <p className="text-white font-mono mt-0.5">{item.current.toFixed(2)}{item.unit}</p>
                        </div>
                        <div>
                          <p className="text-dark-400">上期</p>
                          <p className="text-white font-mono mt-0.5">{item.prev.toFixed(2)}{item.unit}</p>
                        </div>
                        <div>
                          <p className="text-dark-400">差值</p>
                          <p className={cn(
                            'font-mono mt-0.5',
                            diff > 0 ? 'text-danger-400' : diff < 0 ? 'text-success-500' : 'text-dark-400'
                          )}>
                            {diff !== 0 ? (diff > 0 ? '+' : '') + diff.toFixed(2) + item.unit : '-'}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="glow-border p-5">
              <h3 className="text-sm font-semibold text-white mb-4">最近采集记录</h3>
              <div className="space-y-2">
                {records.slice(-8).reverse().map((r) => (
                  <div key={r.id} className="flex items-center justify-between py-2 px-3 bg-dark-700/30 rounded-lg text-xs">
                    <span className="text-dark-400">{r.date}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-primary-400 font-mono">{r.waterLevel.toFixed(2)}m</span>
                      <span className="text-warning-500 font-mono">{r.temperature.toFixed(1)}°C</span>
                      <span className="text-purple-400 font-mono">{r.conductivity.toFixed(0)}μS</span>
                      <span className="text-success-500 font-mono">pH {r.ph.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
