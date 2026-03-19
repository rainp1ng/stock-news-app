'use client';

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Header, Sidebar, NewsCard } from '@/components';
import { getNewsList } from '@/services/api';
import { RefreshCw, Filter } from 'lucide-react';

const sourceOptions = [
  { value: '', label: '全部来源' },
  { value: 'xueqiu', label: '雪球' },
  { value: 'sina', label: '新浪财经' },
  { value: 'eastmoney', label: '东方财富' },
  { value: 'stcn', label: '证券时报' },
];

export default function NewsPage() {
  const searchParams = useSearchParams();
  const [source, setSource] = useState(searchParams.get('source') || '');
  const [page, setPage] = useState(1);

  // 获取资讯列表
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['newsList', source, page],
    queryFn: () => getNewsList({ source: source || undefined, page, limit: 20 }),
  });

  // 监听 URL 参数变化
  useEffect(() => {
    const sourceParam = searchParams.get('source');
    if (sourceParam) {
      setSource(sourceParam);
    }
  }, [searchParams]);

  return (
    <div className="min-h-screen">
      <Header />
      <Sidebar />
      
      <main className="pt-14 lg:pl-64">
        <div className="p-4 md:p-6">
          {/* 页面标题 */}
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-gray-900">资讯列表</h1>
            
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="btn btn-secondary flex items-center gap-2"
            >
              <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
              刷新
            </button>
          </div>

          {/* 筛选器 */}
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-gray-400" />
              <span className="text-sm text-gray-600">来源：</span>
            </div>
            
            <div className="flex gap-2">
              {sourceOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => {
                    setSource(option.value);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                    source === option.value
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* 资讯列表 */}
          {isLoading ? (
            <div className="text-center py-12 text-gray-400">加载中...</div>
          ) : data?.data?.length ? (
            <>
              <div className="space-y-4 mb-6">
                {data.data.map((news) => (
                  <NewsCard key={news._id} news={news} />
                ))}
              </div>

              {/* 分页 */}
              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn btn-secondary disabled:opacity-50"
                >
                  上一页
                </button>
                
                <span className="text-sm text-gray-600">
                  第 {page} 页，共 {data.total} 条
                </span>
                
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={!data.hasMore}
                  className="btn btn-secondary disabled:opacity-50"
                >
                  下一页
                </button>
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-400 mb-2">暂无资讯</p>
              <p className="text-sm text-gray-500">请先运行爬虫采集数据</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
