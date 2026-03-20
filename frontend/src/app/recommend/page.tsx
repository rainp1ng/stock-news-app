'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header, Sidebar, RecommendCard } from '@/components';
import { getRecommendations, generateRecommendations } from '@/services/api';
import { RefreshCw, Zap, AlertCircle } from 'lucide-react';

const marketOptions = [
  { value: '', label: '全部市场' },
  { value: 'sh', label: '沪市' },
  { value: 'sz', label: '深市' },
  { value: 'hk', label: '港股' },
  { value: 'us', label: '美股' },
];

export default function RecommendPage() {
  const [limit, setLimit] = useState(10);
  const [market, setMarket] = useState('');
  const queryClient = useQueryClient();

  // 获取推荐列表
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['recommendations', limit, market],
    queryFn: () => getRecommendations(limit, market || undefined),
  });

  // 生成推荐
  const generateMutation = useMutation({
    mutationFn: generateRecommendations,
    onSuccess: () => {
      // 刷新推荐列表
      queryClient.invalidateQueries({ queryKey: ['recommendations'] });
    },
  });

  return (
    <div className="min-h-screen">
      <Header />
      <Sidebar />
      
      <main className="pt-14 lg:pl-64">
        <div className="p-4 md:p-6">
          {/* 页面标题 */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">股票推荐</h1>
              <p className="text-gray-600 mt-1">基于资讯分析和情感分析的智能推荐</p>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => refetch()}
                disabled={isFetching}
                className="btn btn-secondary flex items-center gap-2"
              >
                <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
                刷新
              </button>

              <button
                onClick={() => generateMutation.mutate()}
                disabled={generateMutation.isPending}
                className="btn btn-primary flex items-center gap-2"
              >
                <Zap size={16} />
                {generateMutation.isPending ? '生成中...' : '生成推荐'}
              </button>
            </div>
          </div>

          {/* 市场筛选 */}
          <div className="flex items-center gap-4 mb-6">
            <span className="text-sm text-gray-600">市场：</span>
            <div className="flex gap-2">
              {marketOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setMarket(option.value)}
                  className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                    market === option.value
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* 提示信息 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="text-blue-500 mt-0.5" size={20} />
              <div className="text-sm text-blue-700">
                <p className="font-medium mb-1">推荐说明</p>
                <ul className="list-disc list-inside space-y-1 text-blue-600">
                  <li>推荐分数基于资讯热度、情感分析、板块轮动等因素综合计算</li>
                  <li>推荐结果每日更新，有效期24小时</li>
                  <li>请先运行爬虫采集数据后再生成推荐</li>
                </ul>
              </div>
            </div>
          </div>

          {/* 推荐列表 */}
          {isLoading ? (
            <div className="text-center py-12 text-gray-400">加载中...</div>
          ) : data?.data?.length ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.data.map((rec) => (
                  <RecommendCard key={rec._id} recommendation={rec} />
                ))}
              </div>

              {/* 加载更多 */}
              {data.data.length >= limit && (
                <div className="text-center mt-6">
                  <button
                    onClick={() => setLimit((l) => l + 10)}
                    className="btn btn-secondary"
                  >
                    加载更多
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12">
              <div className="bg-gray-50 rounded-lg p-8 max-w-md mx-auto">
                <Zap className="mx-auto text-gray-300 mb-4" size={48} />
                <p className="text-gray-400 mb-2">暂无推荐数据</p>
                <p className="text-sm text-gray-500 mb-4">
                  请先运行爬虫采集数据，然后点击"生成推荐"按钮
                </p>
                <button
                  onClick={() => generateMutation.mutate()}
                  disabled={generateMutation.isPending}
                  className="btn btn-primary"
                >
                  {generateMutation.isPending ? '生成中...' : '生成推荐'}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
