import { useState, useMemo, ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ArrowUpDown, ArrowUp, ArrowDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface Column<T> {
  key: keyof T | string;
  header: string;
  accessor?: (row: T) => ReactNode;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  rowKey: keyof T | ((row: T) => string);
  searchable?: boolean;
  searchKeys?: (keyof T)[];
  searchPlaceholder?: string;
  sortable?: boolean;
  defaultSortKey?: keyof T;
  defaultSortOrder?: 'asc' | 'desc';
  pagination?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  onRowClick?: (row: T) => void;
  emptyText?: string;
  className?: string;
}

type SortOrder = 'asc' | 'desc' | null;

export default function DataTable<T extends Record<string, unknown>>({
  data,
  columns,
  rowKey,
  searchable = true,
  searchKeys,
  searchPlaceholder = '搜索...',
  sortable = true,
  defaultSortKey,
  defaultSortOrder = 'desc',
  pagination = true,
  pageSize = 10,
  pageSizeOptions = [10, 20, 50, 100],
  onRowClick,
  emptyText = '暂无数据',
  className,
}: DataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<keyof T | null>(defaultSortKey ?? null);
  const [sortOrder, setSortOrder] = useState<SortOrder>(defaultSortKey ? defaultSortOrder : null);
  const [currentPage, setCurrentPage] = useState(1);
  const [currentPageSize, setCurrentPageSize] = useState(pageSize);

  const filteredData = useMemo(() => {
    if (!searchable || !searchTerm.trim()) return data;

    const term = searchTerm.toLowerCase().trim();
    const keysToSearch = searchKeys ?? (columns.map((c) => c.key as keyof T).filter(Boolean));

    return data.filter((row) =>
      keysToSearch.some((key) => {
        const value = row[key as string];
        return value !== null && value !== undefined && String(value).toLowerCase().includes(term);
      })
    );
  }, [data, searchTerm, searchable, searchKeys, columns]);

  const sortedData = useMemo(() => {
    if (!sortable || !sortKey || !sortOrder) return filteredData;

    return [...filteredData].sort((a, b) => {
      const aVal = a[sortKey as string];
      const bVal = b[sortKey as string];

      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
      }

      const aStr = String(aVal);
      const bStr = String(bVal);
      return sortOrder === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr);
    });
  }, [filteredData, sortKey, sortOrder, sortable]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / currentPageSize));
  const currentPageData = useMemo(() => {
    if (!pagination) return sortedData;
    const start = (currentPage - 1) * currentPageSize;
    return sortedData.slice(start, start + currentPageSize);
  }, [sortedData, currentPage, currentPageSize, pagination]);

  const handleSort = (key: keyof T) => {
    if (!sortable) return;

    if (sortKey === key) {
      if (sortOrder === 'asc') setSortOrder('desc');
      else if (sortOrder === 'desc') setSortOrder(null);
      else setSortOrder('asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  const getRowKey = (row: T): string => {
    if (typeof rowKey === 'function') return rowKey(row);
    return String(row[rowKey as string]);
  };

  const getCellContent = (column: Column<T>, row: T): ReactNode => {
    if (column.accessor) return column.accessor(row);
    const value = row[column.key as string];
    return value as ReactNode;
  };

  const renderSortIcon = (column: Column<T>) => {
    if (!sortable || !column.sortable) return null;
    if (sortKey !== column.key) return <ArrowUpDown className="w-3.5 h-3.5 text-dark-500" />;
    if (sortOrder === 'asc') return <ArrowUp className="w-3.5 h-3.5 text-primary-400" />;
    if (sortOrder === 'desc') return <ArrowDown className="w-3.5 h-3.5 text-primary-400" />;
    return <ArrowUpDown className="w-3.5 h-3.5 text-dark-500" />;
  };

  return (
    <div className={cn('glow-border overflow-hidden', className)}>
      {searchable && (
        <div className="p-4 border-b border-dark-600">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={searchPlaceholder}
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm placeholder:text-dark-400 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all duration-200"
            />
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-dark-800/50">
              {columns.map((column) => (
                <th
                  key={String(column.key)}
                  onClick={() => column.sortable !== false && handleSort(column.key as keyof T)}
                  className={cn(
                    'px-4 py-3 text-sm font-semibold text-dark-200 border-b border-dark-600 whitespace-nowrap',
                    column.align === 'center' && 'text-center',
                    column.align === 'right' && 'text-right',
                    column.sortable !== false && sortable && 'cursor-pointer hover:bg-dark-700/40 transition-colors',
                    column.width && `w-[${column.width}]`
                  )}
                  style={column.width ? { width: column.width } : undefined}
                >
                  <div className={cn('flex items-center gap-1.5', column.align === 'center' && 'justify-center', column.align === 'right' && 'justify-end')}>
                    {column.header}
                    {renderSortIcon(column)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {currentPageData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-dark-400">
                  {emptyText}
                </td>
              </tr>
            ) : (
              currentPageData.map((row) => (
                <tr
                  key={getRowKey(row)}
                  onClick={() => onRowClick?.(row)}
                  className={cn(
                    'border-b border-dark-700/50 transition-colors',
                    onRowClick && 'cursor-pointer hover:bg-primary-600/5'
                  )}
                >
                  {columns.map((column) => (
                    <td
                      key={String(column.key)}
                      className={cn(
                        'px-4 py-3 text-sm text-dark-200 whitespace-nowrap',
                        column.align === 'center' && 'text-center',
                        column.align === 'right' && 'text-right'
                      )}
                    >
                      {getCellContent(column, row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && sortedData.length > 0 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-dark-600">
          <div className="flex items-center gap-2 text-sm text-dark-400">
            <span>共 {sortedData.length} 条</span>
            <select
              value={currentPageSize}
              onChange={(e) => {
                setCurrentPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-dark-800 border border-dark-600 rounded px-2 py-1 text-dark-200 text-sm focus:outline-none focus:border-primary-500"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size} 条/页
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg text-dark-400 hover:text-dark-100 hover:bg-dark-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg text-dark-400 hover:text-dark-100 hover:bg-dark-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-3 text-sm text-dark-200">
              {currentPage} / {totalPages}
            </div>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg text-dark-400 hover:text-dark-100 hover:bg-dark-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg text-dark-400 hover:text-dark-100 hover:bg-dark-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
