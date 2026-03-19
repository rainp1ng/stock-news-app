'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Header, Sidebar } from '@/components';
import { getStockDetail, getStockNews, getRecommendationDetail } from '@/services/api';
import { ArrowLeft, TrendingUp, Newspaper, BarChart3 } from 'lucide-react';
import NewsCard from '@/components/NewsCard';

export default function StockDetailPage() {
  const params = useParams();
  const router = useRouter();
  const stockCode = params.code as string;

  // 获取股票详情
  const { data: stockData, isLoading: stockLoading } = useQuery({
    queryKey: ['stockDetail', stockCode],
    queryFn: () => getStockDetail(stockCode),
  });

  // 获取股票推荐详情
  const { data: recommendData } = useQuery({
    queryKey: ['recommendationDetail', stockCode],
    queryFn: () => getRecommendationDetail(stockCode),
  });

  // 获取股票相关资讯
  const { data: newsData, isLoading: newsLoading } = useQuery({
    queryKey: ['stockNews', stockCode],
    queryFn: () => getStockNews(stockCode, 10),
  });

  const stock = stockData?.data;
  const recommendation = recommendData?.data;
  const news = newsData?.data || [];

  if (stockLoading) {
    return (
      <div className="min-h-screen">
        <Header />
        <Sidebar />
        <main className="pt-14 lg:pl-64">
          <div className="p-4 md:p-6">
            <div className="text-center py-12 text-gray-400">加载中...</div>
          </div>
        </main>
      </div>
    );
  }

  if (!stock) {
    return (
      <div className="min-h-screen">
        <Header />
        <Sidebar />
        <main className="pt-14 lg:pl-64">
          <div className="p-4 md:p-6">
            <div className="text-center py-12">
              <p className="text-gray-400 mb-4">股票不存在</p>
              <button
                onClick={() => router.back()}
                className="btn btn-primary"
              >
                返回上一页
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <Sidebar />
      
      <main className="pt-14 lg:pl-64">
        <div className="p-4 md:p-6 max-w-4xl mx-auto">
          {/* 返回按钮 */}
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
          >
            <ArrowLeft size={20} />
            返回
          </button>

          {/* 股票信息卡片 */}
          <div className="card mb-6">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{stock.name}</h1>
                <p className="text-gray-500 mt-1">
                  {stock.market === 'sh' ? '上海证券交易所' : '深圳证券交易所'} · {stock.code}
                </p>
              </div>
              
              <div className="text-right">
                <div className={`text-3xl font-bold ${
                  (stock.recommendScore || 0) >= 60 ? 'text-rise' : 
                  (stock.recommendScore || 0) >= 40 ? 'text-orange-500' : 'text-gray-500'
                }`}>
                  {stock.recommendScore || '-'}
                </div>
                <p className="text-sm text-gray-400">推荐指数</p>
              </div>
            </div>

            {/* 标签 */}
            <div className="mt-4 flex flex-wrap gap-2">
              {stock.industry && (
                <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm">
                  {stock.industry}
                </span>
              )}
              {stock.sector && (
                <span className="px-3 py-1 bg-primary-50 text-primary-600 rounded-full text-sm">
                  {stock.sector}
                </span>
              )}
            </div>

            {/* 推荐原因 */}
            {stock.recommendReason && (
              <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <span className="font-medium">推荐理由：</span>
                  {stock.recommendReason}
                </p>
              </div>
            )}
          </div>

          {/* 相关资讯 */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Newspaper size={20} />
                相关资讯
              </h2>
            </div>

            {newsLoading ? (
              <div className="text-center py-8 text-gray-400">加载中...</div>
            ) : news.length > 0 ? (
              <div className="space-y-4">
                {news.map((item) => (
                  <NewsCard key={item._id} news={item} />
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">
                暂无相关资讯
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
