'use client';

import { useQuery } from '@tanstack/react-query';
import { Header, Sidebar, NewsCard, RecommendCard } from '@/components';
import { getHotNews, getRecommendations, getNewsList } from '@/services/api';
import Link from 'next/link';
import { ChevronRight, Zap, RefreshCw } from 'lucide-react';

export default function HomePage() {
  // 获取热点资讯
  const { data: hotNewsData, isLoading: hotNewsLoading } = useQuery({
    queryKey: ['hotNews'],
    queryFn: () => getHotNews(5),
  });

  // 获取推荐
  const { data: recommendData, isLoading: recommendLoading } = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => getRecommendations(5),
  });

  // 获取最新资讯
  const { data: latestNewsData, isLoading: latestLoading } = useQuery({
    queryKey: ['latestNews'],
    queryFn: () => getNewsList({ limit: 5 }),
  });

  return (
    <div className="min-h-screen">
      <Header />
      <Sidebar />
      
      <main className="pt-14 lg:pl-64">
        <div className="p-4 md:p-6">
          {/* 欢迎区域 */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              炒股资讯
            </h1>
            <p className="text-gray-600">
              多源股票资讯聚合，智能分析，助您把握市场脉搏
            </p>
          </div>

          {/* 内容网格 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 左侧：热点资讯 + 最新资讯 */}
            <div className="lg:col-span-2 space-y-6">
              {/* 热点资讯 */}
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Zap className="text-yellow-500" size={20} />
                    热点资讯
                  </h2>
                  <Link 
                    href="/news?hot=true" 
                    className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                  >
                    查看更多 <ChevronRight size={16} />
                  </Link>
                </div>
                
                <div className="space-y-3">
                  {hotNewsLoading ? (
                    <div className="text-center py-8 text-gray-400">加载中...</div>
                  ) : hotNewsData?.data?.length ? (
                    hotNewsData.data.map((news) => (
                      <NewsCard key={news._id} news={news} />
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-400">
                      暂无热点资讯
                    </div>
                  )}
                </div>
              </section>

              {/* 最新资讯 */}
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">
                    最新资讯
                  </h2>
                  <Link 
                    href="/news" 
                    className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                  >
                    查看更多 <ChevronRight size={16} />
                  </Link>
                </div>
                
                <div className="space-y-3">
                  {latestLoading ? (
                    <div className="text-center py-8 text-gray-400">加载中...</div>
                  ) : latestNewsData?.data?.length ? (
                    latestNewsData.data.map((news) => (
                      <NewsCard key={news._id} news={news} />
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-400">
                      暂无资讯
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* 右侧：股票推荐 */}
            <div>
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">
                    股票推荐
                  </h2>
                  <Link 
                    href="/recommend" 
                    className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                  >
                    查看更多 <ChevronRight size={16} />
                  </Link>
                </div>
                
                <div className="space-y-3">
                  {recommendLoading ? (
                    <div className="text-center py-8 text-gray-400">加载中...</div>
                  ) : recommendData?.data?.length ? (
                    recommendData.data.map((rec) => (
                      <RecommendCard key={rec._id} recommendation={rec} />
                    ))
                  ) : (
                    <div className="card text-center py-8">
                      <p className="text-gray-400 mb-3">暂无推荐</p>
                      <p className="text-sm text-gray-500">
                        请先运行爬虫采集数据
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
