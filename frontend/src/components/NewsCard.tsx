'use client';

import Link from 'next/link';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/zh-cn';
import { Eye, Flame, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { News } from '@/types';
import { SOURCE_MAP, SENTIMENT_MAP } from '@/types';

dayjs.extend(relativeTime);
dayjs.locale('zh-cn');

interface NewsCardProps {
  news: News;
  showContent?: boolean;
}

export function NewsCard({ news, showContent = false }: NewsCardProps) {
  const sourceInfo = SOURCE_MAP[news.source] || { name: news.source, url: '' };
  const sentimentInfo = news.sentiment ? SENTIMENT_MAP[news.sentiment.label] : null;

  const getSentimentIcon = (label: string) => {
    switch (label) {
      case 'positive':
        return <TrendingUp className="w-4 h-4" />;
      case 'negative':
        return <TrendingDown className="w-4 h-4" />;
      default:
        return <Minus className="w-4 h-4" />;
    }
  };

  return (
    <article className="card-hover group">
      {/* 标题 */}
      <Link href={`/news/${news._id}`}>
        <h3 className="text-lg font-medium text-gray-900 group-hover:text-primary-600 line-clamp-2 mb-2">
          {news.isHot && (
            <Flame className="w-5 h-5 text-orange-500 inline-block mr-1" />
          )}
          {news.title}
        </h3>
      </Link>

      {/* 摘要 */}
      {news.summary && (
        <p className="text-gray-600 text-sm line-clamp-2 mb-3">
          {news.summary}
        </p>
      )}

      {/* 内容预览 */}
      {showContent && (
        <p className="text-gray-600 text-sm line-clamp-3 mb-3">
          {news.content}
        </p>
      )}

      {/* 相关股票 */}
      {news.relatedStocks && news.relatedStocks.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {news.relatedStocks.slice(0, 3).map((stock) => (
            <Link
              key={stock.code}
              href={`/stocks/${stock.code}`}
              className="tag-blue hover:bg-blue-200 transition-colors"
            >
              {stock.name}
            </Link>
          ))}
        </div>
      )}

      {/* 元信息 */}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <div className="flex items-center gap-3">
          {/* 来源 */}
          <span className="font-medium">{sourceInfo.name}</span>
          
          {/* 情感分析 */}
          {sentimentInfo && (
            <span className={`flex items-center gap-1 ${sentimentInfo.color}`}>
              {getSentimentIcon(news.sentiment!.label)}
              {sentimentInfo.label}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* 浏览量 */}
          <span className="flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {news.viewCount}
          </span>
          
          {/* 发布时间 */}
          <span title={dayjs(news.publishTime).format('YYYY-MM-DD HH:mm')}>
            {dayjs(news.publishTime).fromNow()}
          </span>
        </div>
      </div>
    </article>
  );
}
