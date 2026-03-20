'use client';

import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header, Sidebar } from '@/components';
import { getHotStocks, importKline, updateQuotes } from '@/services/api';
import { Play, Pause, RefreshCw, Settings, Clock, Database, AlertCircle, CheckCircle, Upload, Download, TrendingUp } from 'lucide-react';
import clsx from 'clsx';

interface CrawlerStatus {
  isRunning: boolean;
  crawlers: string[];
  interval: number;
}

const intervalOptions = [
  { value: 300000, label: '5分钟' },
  { value: 600000, label: '10分钟' },
  { value: 1800000, label: '30分钟' },
  { value: 3600000, label: '1小时' },
  { value: 7200000, label: '2小时' },
];

const crawlerSources = [
  { id: 'xueqiu', name: '雪球', url: 'https://xueqiu.com' },
  { id: 'sina', name: '新浪财经', url: 'https://finance.sina.com.cn' },
  { id: 'eastmoney', name: '东方财富', url: 'https://www.eastmoney.com' },
  { id: 'stcn', name: '证券时报', url: 'https://www.stcn.com' },
];

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [selectedInterval, setSelectedInterval] = useState(600000);
  const [importCode, setImportCode] = useState('');
  const [importResult, setImportResult] = useState<{ success: boolean; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 获取爬虫状态
  const { data: status, isLoading: statusLoading, refetch } = useQuery<CrawlerStatus>({
    queryKey: ['crawlerStatus'],
    queryFn: async () => {
      const res = await fetch('/api/crawler/status');
      return res.json();
    },
    refetchInterval: 5000,
  });

  // 获取热门股票列表
  const { data: hotStocks } = useQuery({
    queryKey: ['hotStocks'],
    queryFn: getHotStocks,
  });

  // 启动爬虫
  const startMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/crawler/start', { method: 'POST' });
      return res.json();
    },
    onSuccess: () => refetch(),
  });

  // 停止爬虫
  const stopMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/crawler/stop', { method: 'POST' });
      return res.json();
    },
    onSuccess: () => refetch(),
  });

  // 手动执行一次
  const runOnceMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/crawler/run', { method: 'POST' });
      return res.json();
    },
    onSuccess: () => refetch(),
  });

  // 更新行情数据
  const updateQuotesMutation = useMutation({
    mutationFn: updateQuotes,
  });

  // 导入K线数据
  const importMutation = useMutation({
    mutationFn: (data: { code: string; csvData: string }) => importKline(data.code, data.csvData),
    onSuccess: (result) => {
      setImportResult({ success: result.success, message: result.data?.message || result.error || '' });
    },
    onError: (error: any) => {
      setImportResult({ success: false, message: error.message || '导入失败' });
    },
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !importCode) {
      setImportResult({ success: false, message: '请先输入股票代码' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const csvData = e.target?.result as string;
      importMutation.mutate({ code: importCode, csvData });
    };
    reader.readAsText(file);
  };

  const formatInterval = (ms: number) => `${ms / 60000}分钟`;

  return (
    <div className="min-h-screen">
      <Header />
      <Sidebar />

      <main className="pt-14 lg:pl-64">
        <div className="p-4 md:p-6">
          {/* 页面标题 */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">系统设置</h1>
            <p className="text-gray-600 mt-1">爬虫管理、数据导入与系统配置</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 爬虫状态 */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-4">
                <Settings size={20} />
                爬虫状态
              </h2>

              <div className="flex items-center gap-2 mb-4">
                {status?.isRunning ? (
                  <span className="flex items-center gap-1 text-green-600">
                    <CheckCircle size={16} /> 运行中
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-gray-500">
                    <Pause size={16} /> 已停止
                  </span>
                )}
                <span className="text-gray-400">|</span>
                <span className="text-sm text-gray-600">频率: {formatInterval(status?.interval || 600000)}</span>
              </div>

              <div className="flex gap-2 flex-wrap">
                {status?.isRunning ? (
                  <button onClick={() => stopMutation.mutate()} disabled={stopMutation.isPending} className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 flex items-center gap-2 disabled:opacity-50">
                    <Pause size={16} /> 停止
                  </button>
                ) : (
                  <button onClick={() => startMutation.mutate()} disabled={startMutation.isPending} className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2 disabled:opacity-50">
                    <Play size={16} /> 启动
                  </button>
                )}
                <button onClick={() => runOnceMutation.mutate()} disabled={runOnceMutation.isPending || status?.isRunning} className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center gap-2 disabled:opacity-50">
                  <RefreshCw size={16} className={runOnceMutation.isPending ? 'animate-spin' : ''} /> 执行一次
                </button>
              </div>

              {/* 数据源列表 */}
              <div className="mt-4 pt-4 border-t border-gray-100">
                <h3 className="text-sm font-medium text-gray-700 mb-2">数据源</h3>
                <div className="space-y-1">
                  {crawlerSources.map((source) => (
                    <div key={source.id} className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">{source.name}</span>
                      <span className="text-gray-400">{source.url}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 行情数据 */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-4">
                <TrendingUp size={20} />
                行情数据
              </h2>

              <div className="mb-4">
                <button onClick={() => updateQuotesMutation.mutate()} disabled={updateQuotesMutation.isPending} className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center gap-2 disabled:opacity-50">
                  <RefreshCw size={16} className={updateQuotesMutation.isPending ? 'animate-spin' : ''} />
                  更新行情数据
                </button>
                {updateQuotesMutation.data && (
                  <p className="text-sm text-gray-600 mt-2">{updateQuotesMutation.data.data?.message}</p>
                )}
              </div>

              {/* 热门股票 */}
              <div className="pt-4 border-t border-gray-100">
                <h3 className="text-sm font-medium text-gray-700 mb-2">热门股票</h3>
                <div className="grid grid-cols-2 gap-2">
                  {hotStocks?.data?.stocks?.slice(0, 8).map((stock) => (
                    <div key={stock.code} className="text-sm p-2 bg-gray-50 rounded">
                      <span className="font-medium">{stock.name}</span>
                      <span className="text-gray-400 ml-1">{stock.code}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 数据导入 */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-4">
                <Upload size={20} />
                数据导入
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">股票代码</label>
                  <input type="text" value={importCode} onChange={(e) => setImportCode(e.target.value.toUpperCase())} placeholder="如: 600519" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CSV文件</label>
                  <input ref={fileInputRef} type="file" accept=".csv" onChange={handleFileUpload} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
                  <p className="text-xs text-gray-500 mt-1">格式: 日期,开盘,最高,最低,收盘,成交量</p>
                </div>

                {importResult && (
                  <div className={clsx('p-3 rounded-lg', importResult.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700')}>
                    {importResult.message}
                  </div>
                )}
              </div>
            </div>

            {/* 爬取频率 */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-4">
                <Clock size={20} />
                爬取频率
              </h2>

              <div className="flex flex-wrap gap-2">
                {intervalOptions.map((option) => (
                  <button key={option.value} onClick={() => setSelectedInterval(option.value)} className={clsx('px-4 py-2 rounded-lg transition-colors', selectedInterval === option.value ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')}>
                    {option.label}
                  </button>
                ))}
              </div>

              <p className="text-sm text-gray-500 mt-3">* 频率修改将在下次启动爬虫时生效</p>
            </div>
          </div>

          {/* 提示信息 */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mt-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="text-amber-500 mt-0.5" size={20} />
              <div className="text-sm text-amber-700">
                <p className="font-medium mb-1">注意事项</p>
                <ul className="list-disc list-inside space-y-1 text-amber-600">
                  <li>当前网络环境无法访问外部API，数据为模拟生成</li>
                  <li>可手动导入CSV格式的K线数据</li>
                  <li>爬虫服务会定期获取最新资讯</li>
                  <li>部分数据源可能需要代理访问</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
