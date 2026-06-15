import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  Upload,
  Download,
  Calendar,
  Eye,
  CheckCircle,
  XCircle,
  AlertCircle,
  X,
  FileUp,
  ChevronDown,
  BarChart3,
  Trash2,
  Clock,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import DataTable from '@/components/ui/DataTable';
import { plansApi } from '@/services/api';
import type { MiningPlan, MiningPlanStatus } from '@shared/types';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

interface PlanRow {
  id: string;
  year: number;
  regionCode: string;
  regionName: string;
  status: MiningPlanStatus;
  uploadedAt: string;
  uploadedBy: string;
  [key: string]: unknown;
}

interface UploadedRow {
  districtCode: string;
  districtName: string;
  plannedVolume: number;
  redLineVolume: number;
  valid: boolean;
  error?: string;
}

const statusMap: Record<MiningPlanStatus, { label: string; color: string; bg: string }> = {
  draft: { label: '草稿', color: 'text-dark-300', bg: 'bg-dark-600/50' },
  submitted: { label: '已提交', color: 'text-warning-500', bg: 'bg-warning-500/15' },
  approved: { label: '已批准', color: 'text-success-500', bg: 'bg-success-500/15' },
};

export default function MiningPlan() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedRows, setUploadedRows] = useState<UploadedRow[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [validationSummary, setValidationSummary] = useState<{
    total: number;
    valid: number;
    invalid: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadPlans = useCallback(async () => {
    setPlans([]);
    setLoading(true);
    const params: Record<string, string | number> = { year };
    if (user && user.role !== 'national') {
      params.regionCode = user.regionCode;
    }
    const res = await plansApi.getPlans(params);
    if (res.success && res.data) {
      const mapped = res.data.map((p: MiningPlan) => ({
        id: p.id,
        year: p.year,
        regionCode: p.regionCode,
        regionName: p.regionName,
        status: p.status,
        uploadedAt: p.uploadedAt,
        uploadedBy: p.uploadedBy,
      }));
      setPlans(mapped);
    }
    setLoading(false);
  }, [year, user?.id, user?.role, user?.regionCode]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

  const downloadTemplate = () => {
    const template = [
      ['分区代码', '分区名称', '计划开采量(万m³)', '红线量(万m³)'],
      ['130100', '示例分区A', 1200, 1000],
      ['130200', '示例分区B', 800, 900],
    ];
    const ws = XLSX.utils.aoa_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '开采计划');
    XLSX.writeFile(wb, `开采计划模板_${year}.xlsx`);
  };

  const validateFile = (file: File): boolean => {
    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    const validExts = ['.xlsx', '.xls'];
    const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    return validTypes.includes(file.type) || validExts.includes(ext);
  };

  const parseFile = async (file: File) => {
    if (!validateFile(file)) {
      setUploadedRows([]);
      setValidationSummary({ total: 0, valid: 0, invalid: 0 });
      return;
    }

    setUploadedFile(file);

    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as unknown[][];

    if (data.length <= 1) {
      setUploadedRows([]);
      setValidationSummary({ total: 0, valid: 0, invalid: 0 });
      return;
    }

    const rows: UploadedRow[] = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const districtCode = String(row[0] || '').trim();
      const districtName = String(row[1] || '').trim();
      const plannedVolume = Number(row[2]) || 0;
      const redLineVolume = Number(row[3]) || 0;

      let valid = true;
      let error: string | undefined;

      if (!districtCode || !districtName) {
        valid = false;
        error = '分区代码或名称不能为空';
      } else if (plannedVolume <= 0 || redLineVolume <= 0) {
        valid = false;
        error = '开采量必须为正数';
      }

      rows.push({
        districtCode,
        districtName,
        plannedVolume,
        redLineVolume,
        valid,
        error,
      });
    }

    setUploadedRows(rows);
    setValidationSummary({
      total: rows.length,
      valid: rows.filter((r) => r.valid).length,
      invalid: rows.filter((r) => !r.valid).length,
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) parseFile(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) parseFile(file);
  };

  const handleConfirmUpload = async () => {
    if (!uploadedRows.length || validationSummary?.invalid) return;

    setSubmitting(true);
    const districtPlans = uploadedRows.map((r) => ({
      districtCode: r.districtCode,
      districtName: r.districtName,
      plannedVolume: r.plannedVolume,
      redLineVolume: r.redLineVolume,
    }));

    const res = await plansApi.createPlan({
      year,
      regionCode: '130000',
      regionName: '河北省',
      districtPlans,
    });

    setSubmitting(false);
    if (res.success) {
      setShowUploadModal(false);
      setUploadedFile(null);
      setUploadedRows([]);
      setValidationSummary(null);
      loadPlans();
    }
  };

  const closeUploadModal = () => {
    setShowUploadModal(false);
    setUploadedFile(null);
    setUploadedRows([]);
    setValidationSummary(null);
  };

  const columns = [
    {
      key: 'year',
      header: '年度',
      sortable: true,
      align: 'center' as const,
      accessor: (row: PlanRow) => (
        <span className="text-dark-200">{row.year}年</span>
      ),
    },
    {
      key: 'regionName',
      header: '区域',
      sortable: true,
      accessor: (row: PlanRow) => (
        <span className="text-dark-200">{row.regionName}</span>
      ),
    },
    {
      key: 'status',
      header: '状态',
      sortable: true,
      align: 'center' as const,
      accessor: (row: PlanRow) => {
        const s = statusMap[row.status];
        return (
          <span className={cn('inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium', s.bg, s.color)}>
            {row.status === 'approved' ? (
              <CheckCircle className="w-3 h-3" />
            ) : row.status === 'submitted' ? (
              <Clock className="w-3 h-3" />
            ) : (
              <AlertCircle className="w-3 h-3" />
            )}
            {s.label}
          </span>
        );
      },
    },
    {
      key: 'uploadedAt',
      header: '上传时间',
      sortable: true,
      accessor: (row: PlanRow) => (
        <span className="text-dark-400 text-sm">{row.uploadedAt}</span>
      ),
    },
    {
      key: 'actions',
      header: '操作',
      align: 'center' as const,
      accessor: (row: PlanRow) => (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/risk-prediction/${row.id}`);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-500/15 text-primary-400 text-xs font-medium hover:bg-primary-500/25 transition-colors"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            风险分析
          </button>
          <button
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-dark-700 text-dark-300 text-xs font-medium hover:bg-dark-600 hover:text-dark-100 transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            查看
          </button>
          <button
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-dark-700 text-danger-400 text-xs font-medium hover:bg-danger-500/15 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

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
              <FileSpreadsheet className="w-6 h-6 text-primary-400" />
              开采计划管理
            </h1>
            <p className="text-sm text-dark-400 mt-1">上传、管理年度地下水开采计划</p>
          </div>
        </div>

        <div className="bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl p-5 mb-5">
          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={downloadTemplate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-dark-700 border border-dark-600 text-dark-100 text-sm font-medium hover:bg-dark-600 hover:border-dark-500 transition-all"
            >
              <Download className="w-4 h-4 text-primary-400" />
              下载Excel模板
            </button>

            <button
              onClick={() => setShowUploadModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 text-white text-sm font-medium hover:from-primary-400 hover:to-primary-500 shadow-glow-primary transition-all"
            >
              <Upload className="w-4 h-4" />
              上传计划
            </button>

            <div className="flex-1" />

            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-dark-400" />
              <span className="text-sm text-dark-400">选择年份：</span>
              <div className="relative">
                <select
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="appearance-none pl-3 pr-8 py-2 rounded-lg bg-dark-700 border border-dark-600 text-dark-100 text-sm font-medium focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-colors cursor-pointer"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}年
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-dark-800/60 backdrop-blur border border-dark-600 rounded-xl overflow-hidden">
          {loading ? (
            <div className="py-20 text-center text-dark-400">加载中...</div>
          ) : (
            <DataTable<PlanRow>
              data={plans}
              columns={columns}
              rowKey="id"
              searchable={true}
              searchPlaceholder="搜索区域..."
              searchKeys={['regionName' as keyof PlanRow]}
              sortable={true}
              pagination={true}
              emptyText="暂无开采计划数据"
            />
          )}
        </div>
      </div>

      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-900/80 backdrop-blur-sm">
          <div className="relative w-full max-w-4xl max-h-[90vh] bg-dark-800 border border-dark-600 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-dark-600">
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <FileUp className="w-5 h-5 text-primary-400" />
                上传开采计划
              </h3>
              <button
                onClick={closeUploadModal}
                className="p-1.5 rounded-lg text-dark-400 hover:text-white hover:bg-dark-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  'relative border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all',
                  isDragging
                    ? 'border-primary-400 bg-primary-500/10'
                    : 'border-dark-600 hover:border-primary-500/50 hover:bg-dark-700/30'
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <Upload
                  className={cn(
                    'w-12 h-12 mx-auto mb-3',
                    isDragging ? 'text-primary-400' : 'text-dark-400'
                  )}
                />
                <p className="text-sm font-medium text-dark-100 mb-1">
                  {uploadedFile ? uploadedFile.name : '点击或拖拽Excel文件到此处'}
                </p>
                <p className="text-xs text-dark-400">支持 .xlsx, .xls 格式，建议使用模板填写</p>
              </div>

              {validationSummary && (
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-dark-700/50 border border-dark-600 rounded-xl p-4 text-center">
                    <p className="text-2xl font-bold text-white">{validationSummary.total}</p>
                    <p className="text-xs text-dark-400 mt-1">总行数</p>
                  </div>
                  <div className="bg-success-500/10 border border-success-500/30 rounded-xl p-4 text-center">
                    <p className="text-2xl font-bold text-success-500">{validationSummary.valid}</p>
                    <p className="text-xs text-dark-400 mt-1">校验通过</p>
                  </div>
                  <div className="bg-danger-500/10 border border-danger-500/30 rounded-xl p-4 text-center">
                    <p className="text-2xl font-bold text-danger-500">{validationSummary.invalid}</p>
                    <p className="text-xs text-dark-400 mt-1">校验失败</p>
                  </div>
                </div>
              )}

              {uploadedRows.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-white mb-3">数据预览与校验结果</h4>
                  <div className="border border-dark-600 rounded-xl overflow-hidden max-h-80 overflow-y-auto">
                    <table className="w-full">
                      <thead className="bg-dark-700/50 sticky top-0">
                        <tr>
                          <th className="px-4 py-2.5 text-left text-xs font-semibold text-dark-200">分区代码</th>
                          <th className="px-4 py-2.5 text-left text-xs font-semibold text-dark-200">分区名称</th>
                          <th className="px-4 py-2.5 text-right text-xs font-semibold text-dark-200">计划开采量(万m³)</th>
                          <th className="px-4 py-2.5 text-right text-xs font-semibold text-dark-200">红线量(万m³)</th>
                          <th className="px-4 py-2.5 text-center text-xs font-semibold text-dark-200 w-32">校验结果</th>
                        </tr>
                      </thead>
                      <tbody>
                        {uploadedRows.map((row, idx) => (
                          <tr key={idx} className="border-t border-dark-700/50">
                            <td className="px-4 py-2.5 text-sm text-dark-200">{row.districtCode}</td>
                            <td className="px-4 py-2.5 text-sm text-dark-200">{row.districtName}</td>
                            <td className="px-4 py-2.5 text-sm text-dark-200 text-right">
                              {row.plannedVolume.toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 text-sm text-dark-200 text-right">
                              {row.redLineVolume.toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              {row.valid ? (
                                <span className="inline-flex items-center gap-1 text-success-500 text-xs font-medium">
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  通过
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-danger-400 text-xs font-medium" title={row.error}>
                                  <XCircle className="w-3.5 h-3.5" />
                                  {row.error || '失败'}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-dark-600">
              <button
                onClick={closeUploadModal}
                className="px-4 py-2.5 rounded-lg bg-dark-700 border border-dark-600 text-dark-100 text-sm font-medium hover:bg-dark-600 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleConfirmUpload}
                disabled={!uploadedRows.length || !!validationSummary?.invalid || submitting}
                className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 text-white text-sm font-medium hover:from-primary-400 hover:to-primary-500 shadow-glow-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
              >
                {submitting ? '上传中...' : '确认上传'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
