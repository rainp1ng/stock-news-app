'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { ArrowLeft, Eye, ExternalLink, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import Link from 'next/link';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/zh-cn';
import { Header, Loading, ErrorMessage, EmptyState } from '@/components';
import { newsApi } from '@/services/api';
import { SOURCE_MAP, SENTIMENT_MAP } from '@/types';

dayjs.extend(relativeTime);
dayjs.locale('zh-cn');

export default function NewsDetailPage() {
  const params = useParams();
  const id = params.id as string;

  // 获取资讯详情
  const {
    data,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['news', id],
    queryFn: () => newsApi.getDetail(id),
    enabled: !!id,
  });

  const news = data?.data;
  const sourceInfo = news?.source ? SOURCE_MAP[news.source] : null;
  const sentimentInfo = news?.sentiment ? SENTIMENT_MAP[news.sentiment.label] : null;

  const getSentimentIcon = (label: string) => {
    switch (label) {
      case 'positive':
        return <TrendingUp className="w-5 h-5" />;
      case 'negative':
        return <TrendingDown className="w-5 h-5" />;
      default:
        return <Minus className="w-5 h-5" />;
    }
  };

  return (
    <>
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-6">
        {/* 返回按钮 */}
        <Link
          href="/news"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          返回资讯列表
        </Link>

        {isLoading ? (
          <Loading />
        ) : error ? (
          <ErrorMessage message="加载资讯失败" onRetry={() => refetch()} />
        ) : !news ? (
          <EmptyState message="资讯不存在" />
        ) : (
          <article>
            {/* 标题 */}
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
              {news.title}
            </h1>

            {/* 元信息 */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-6">
              {/* 来源 */}
              {sourceInfo && (
                <span className="font-medium text-gray-700">{sourceInfo.name}</span>
              )}

              {/* 发布时间 */}
              <span>
                {dayjs(news.publishTime).format('YYYY-MM-DD HH:mm')}
              </span>

              {/* 浏览量 */}
              <span className="flex items-center gap-1">
                <Eye className="w-4 h-4" />
                {news.viewCount} 次浏览
              </span>

              {/* 情感分析 */}
              {sentimentInfo && (
                <span className={`flex items-center gap-1 ${sentimentInfo.color}`}>
                  {getSentimentIcon(news.sentiment!.label)}
                  {sentimentInfo.label}
                  <span className="text-xs">
                    ({(news.sentiment!.score * 100).toFixed(0)}%)
                  </span>
                </span>
              )}
            </div>

            {/* 相关股票 */}
            {news.relatedStocks && news.relatedStocks.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                <span className="text-gray-500 text-sm">相关股票：</span>
                {news.relatedStocks.map((stock) => (
                  <Link
                    key={stock.code}
                    href={`/stock/${stock.code}`}
                    className="tag-blue hover:bg-blue-200 transition-colors"
                  >
                    {stock.name}
                  </Link>
                ))}
              </div>
            )}

            {/* 摘要 */}
            {news.summary && (
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <h3 className="font-medium text-gray-900 mb-2">摘要</h3>
                <p className="text-gray-600">{news.summary}</p>
              </div>
            )}

            {/* 正文 */}
            <div className="prose prose-gray max-w-none mb-6">
              {news.content?.split('\n').map((paragraph, index) => (
                <p key={index} className="mb-4 text-gray-700 leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>

            {/* 关键词 */}
            {news.keywords && news.keywords.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {news.keywords.map((keyword) => (
                  <span key={keyword} className="tag-gray">
                    {keyword}
                  </span>
                ))}
              </div>
            )}

            {/* 原文链接 */}
            {news.sourceUrl && (
              <div className="border-t border-gray-200 pt-6">
                <a
                  href={news.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-primary-600 hover:text-primary-700"
                >
                  <ExternalLink className="w-4 h-4" />
                  查看原文
                </a>
              </div>
            )}
          </article>
        )}
      </main>
    </>
  );
}
