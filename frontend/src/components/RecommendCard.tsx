'use client';

import Link from 'next/link';
import { TrendingUp, Star, AlertCircle, BarChart3, Flame } from 'lucide-react';
import type { Recommendation } from '@/types';

interface RecommendCardProps {
  recommendation: Recommendation;
}

const REASON_TYPE_MAP: Record<string, { label: string; icon: typeof Star; color: string }> = {
  hot: { label: '热度', icon: Flame, color: 'text-orange-500 bg-orange-50' },
  sentiment: { label: '情感', icon: TrendingUp, color: 'text-red-500 bg-red-50' },
  sector: { label: '板块', icon: BarChart3, color: 'text-blue-500 bg-blue-50' },
  tech: { label: '技术', icon: AlertCircle, color: 'text-purple-500 bg-purple-50' },
};

export function RecommendCard({ recommendation }: RecommendCardProps) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-red-500';
    if (score >= 60) return 'text-orange-500';
    if (score >= 40) return 'text-yellow-500';
    return 'text-gray-500';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-red-50';
    if (score >= 60) return 'bg-orange-50';
    if (score >= 40) return 'bg-yellow-50';
    return 'bg-gray-50';
  };

  return (
    <div className="card-hover">
      <div className="flex items-start justify-between mb-3">
        {/* 股票信息 */}
        <div className="flex-1">
          <Link 
            href={`/stocks/${recommendation.stockCode}`}
            className="text-lg font-semibold text-gray-900 hover:text-primary-600"
          >
            {recommendation.stockName}
          </Link>
          <p className="text-sm text-gray-500">{recommendation.stockCode}</p>
        </div>

        {/* 评分 */}
        <div className={`text-center px-4 py-2 rounded-lg ${getScoreBg(recommendation.score)}`}>
          <div className={`text-2xl font-bold ${getScoreColor(recommendation.score)}`}>
            {recommendation.score}
          </div>
          <div className="text-xs text-gray-500">推荐分</div>
        </div>
      </div>

      {/* 推荐原因 */}
      <div className="space-y-2">
        <div className="text-sm text-gray-600 font-medium mb-2">推荐理由</div>
        {recommendation.reasons.map((reason, index) => {
          const reasonInfo = REASON_TYPE_MAP[reason.type] || {
            label: reason.type,
            icon: Star,
            color: 'text-gray-500 bg-gray-50',
          };
          const Icon = reasonInfo.icon;

          return (
            <div key={index} className="flex items-start gap-2 text-sm">
              <span className={`flex items-center gap-1 px-2 py-0.5 rounded ${reasonInfo.color}`}>
                <Icon className="w-3 h-3" />
                {reasonInfo.label}
              </span>
              <span className="text-gray-600 flex-1">{reason.description}</span>
            </div>
          );
        })}
      </div>

      {/* 风险提示 */}
      <div className="mt-4 pt-3 border-t border-gray-100">
        <p className="text-xs text-gray-400">
          ⚠️ 以上推荐仅供参考，不构成投资建议。投资有风险，入市需谨慎。
        </p>
      </div>
    </div>
  );
}
