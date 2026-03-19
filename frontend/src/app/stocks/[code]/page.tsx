'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, TrendingUp, TrendingDown, Minus, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { Header, NewsCard, Loading, ErrorMessage, EmptyState } from '@/components';
import { stockApi, recommendApi } from '@/services/api';
import { SENTIMENT_MAP } from '@/types';

interface StockDetailPageProps {
  params: Promise<{ code: string }>;
}

export default function StockDetailPage({ params }: StockDetailPageProps) {
  const { code } = use(params);

  // 获取股票详情
  const { 
    data: stockData, 
    isLoading: stockLoading, 
    error: stockError 
  } = useQuery({
    queryKey: ['stock', code],
    queryFn: () => stockApi.getDetail(code),
  });

  // 获取相关资讯
  const { 
    data: newsData, 
    isLoading: newsLoading 
  } = useQuery({
    queryKey: ['stock', code, 'news'],
    queryFn: () => stockApi.getNews(code, 10),
    enabled: !!stockData?.success,
  });

  // 获取推荐信息
  const { 
    data: recommendData 
  } = useQuery({
    queryKey: ['recommendation', code],
    queryFn: () => recommendApi.getDetail(code),
    enabled: !!stockData?.success,
  });

  const stock = stockData?.data;
  const recommendation = recommendData?.data;

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-red-500';
    if (score >= 60) return 'text-orange-500';
    if (score >= 40) return 'text-yellow-500';
    return 'text-gray-500';
  };

  const getMarketLabel = (market: string) => {
    return market === 'sh' ? '上海证券交易所' : '深圳证券交易所';
  };

  return (
    <>
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* 返回按钮 */}
        <Link 
          href="/"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          返回首页
        </Link>

        {stockLoading ? (
          <Loading />
        ) : stockError ? (
          <ErrorMessage message="加载股票信息失败" />
        ) : !stock ? (
          <EmptyState message="股票不存在" />
        ) : (
          <>
            {/* 股票基本信息 */}
            <div className="card mb-6">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{stock.name}</h1>
                  <p className="text-gray-500">{stock.code} · {getMarketLabel(stock.market)}</p>
                </div>
                {recommendation && (
                  <div className="text-center px-6 py-3 bg-gray-50 rounded-lg">
                    <div className={`text-3xl font-bold ${getScoreColor(recommendation.score)}`}>
                      {recommendation.score}
                    </div>
                    <div className="text-xs text-gray-500">推荐分</div>
                  </div>
                )}
              </div>

              {/* 标签 */}
              {stock.tags && stock.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {stock.tags.map((tag) => (
                    <span key={tag} className="tag-gray">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* 行业和板块 */}
              {(stock.industry || stock.sector) && (
                <div className="mt-4 text-sm text-gray-600">
                  {stock.industry && <span>行业：{stock.industry}</span>}
                  {stock.industry && stock.sector && <span className="mx-2">·</span>}
                  {stock.sector && <span>板块：{stock.sector}</span>}
                </div>
              )}
            </div>

            {/* 推荐理由 */}
            {recommendation && recommendation.reasons && recommendation.reasons.length > 0 && (
              <div className="card mb-6">
                <h2 className="font-bold text-gray-900 mb-4">推荐理由</h2>
                <div className="space-y-3">
                  {recommendation.reasons.map((reason, index) => {
                    const sentimentInfo = SENTIMENT_MAP[reason.type] || null;
                    const getIcon = () => {
                      switch (reason.type) {
                        case 'hot': return '🔥';
                        case 'sentiment': return '📊';
                        case 'sector': return '📈';
                        case 'tech': return '⚙️';
                        default: return '📌';
                      }
                    };

                    return (
                      <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                        <span className="text-lg">{getIcon()}</span>
                        <div>
                          <span className="font-medium text-gray-900 capitalize">{reason.type}</span>
                          <p className="text-gray-600 text-sm mt-1">{reason.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 相关资讯 */}
            <div className="card">
              <h2 className="font-bold text-gray-900 mb-4">相关资讯</h2>
              
              {newsLoading ? (
                <Loading />
              ) : newsData?.data?.length === 0 ? (
                <EmptyState message="暂无相关资讯" />
              ) : (
                <div className="space-y-4">
                  {newsData?.data?.map((news) => (
                    <div key={news._id} className="pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                      <NewsCard news={news} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 风险提示 */}
            <div className="mt-6 p-4 bg-yellow-50 rounded-lg text-sm text-yellow-800">
              <p className="font-medium mb-1">⚠️ 风险提示</p>
              <p>以上信息仅供参考，不构成投资建议。股票市场存在风险，投资需谨慎。</p>
            </div>
          </>
        )}
      </main>
    </>
  );
}
