'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Header, Sidebar } from '@/components';
import { getStrategyDashboard } from '@/services/api';
import { RefreshCw, TrendingUp, TrendingDown, Minus, AlertCircle, BarChart3, Target, Shield, Zap } from 'lucide-react';
import clsx from 'clsx';
import type { StrategyAnalysis } from '@/types';

// 市场配置
const MARKETS = {
  all: { label: '全部', color: 'bg-gray-600' },
  a: { label: 'A股', color: 'bg-red-500', codes: ['sh', 'sz'] },
  hk: { label: '港股', color: 'bg-green-500', codes: ['hk'] },
  us: { label: '美股', color: 'bg-purple-500', codes: ['us'] },
};

const MARKET_LABELS: Record<string, string> = { sh: '沪', sz: '深', hk: '港', us: '美' };
const MARKET_COLORS: Record<string, string> = {
  sh: 'bg-red-100 text-red-700',
  sz: 'bg-blue-100 text-blue-700',
  hk: 'bg-green-100 text-green-700',
  us: 'bg-purple-100 text-purple-700',
};

// 指数行情卡片
function IndexCard({ index }: { index: { code: string; name: string; price: number; change: number; changePercent: number; market: string }}) {
  const isUp = index.changePercent > 0;
  const isDown = index.changePercent < 0;

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <span className="font-medium text-gray-900">{index.name}</span>
        <span className={clsx('text-xs px-2 py-0.5 rounded', MARKET_COLORS[index.market])}>
          {MARKET_LABELS[index.market]}
        </span>
      </div>
      <div className="text-2xl font-bold text-gray-900 mb-1">{index.price.toFixed(2)}</div>
      <div className={clsx('flex items-center gap-2 text-sm', isUp && 'text-red-500', isDown && 'text-green-500', !isUp && !isDown && 'text-gray-500')}>
        {isUp && <TrendingUp size={16} />}
        {isDown && <TrendingDown size={16} />}
        {!isUp && !isDown && <Minus size={16} />}
        <span>{index.change.toFixed(2)}</span>
        <span>({index.changePercent.toFixed(2)}%)</span>
      </div>
    </div>
  );
}

// 市场情绪指示器
function SentimentIndicator({ sentiment }: { sentiment: { overall: 'bullish' | 'bearish' | 'neutral'; score: number; description: string }}) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-medium text-gray-900">市场情绪</h3>
        <span className={clsx(
          'text-sm font-medium px-2 py-1 rounded',
          sentiment.overall === 'bullish' && 'bg-red-100 text-red-700',
          sentiment.overall === 'bearish' && 'bg-green-100 text-green-700',
          sentiment.overall === 'neutral' && 'bg-gray-100 text-gray-700'
        )}>
          {sentiment.overall === 'bullish' ? '看涨' : sentiment.overall === 'bearish' ? '看跌' : '中性'}
        </span>
      </div>
      <div className="mb-3">
        <div className="flex justify-between text-sm text-gray-600 mb-1">
          <span>情绪指数</span>
          <span>{sentiment.score}</span>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div className={clsx('h-full transition-all duration-500', sentiment.score >= 60 ? 'bg-red-500' : sentiment.score <= 40 ? 'bg-green-500' : 'bg-gray-400')} style={{ width: `${sentiment.score}%` }} />
        </div>
      </div>
      <p className="text-sm text-gray-600">{sentiment.description}</p>
    </div>
  );
}

// 走势概率条
function TrendProbBar({ direction, probability, reason }: { direction: string; probability: number; reason: string }) {
  const colors = {
    up: 'bg-red-500',
    down: 'bg-green-500',
    sideways: 'bg-gray-400',
  };
  const labels = { up: '上涨', down: '下跌', sideways: '震荡' };
  const icons = {
    up: <TrendingUp size={14} className="text-red-500" />,
    down: <TrendingDown size={14} className="text-green-500" />,
    sideways: <Minus size={14} className="text-gray-400" />,
  };

  return (
    <div className="mb-2">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1">
          {icons[direction as keyof typeof icons]}
          <span className="text-sm font-medium">{labels[direction as keyof typeof labels]}</span>
        </div>
        <span className="text-sm font-bold">{probability}%</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={clsx('h-full transition-all', colors[direction as keyof typeof colors])} style={{ width: `${probability}%` }} />
      </div>
      <p className="text-xs text-gray-500 mt-1">{reason}</p>
    </div>
  );
}

// 策略卡片
function StrategyCard({ strategy }: { strategy: StrategyAnalysis }) {
  const [showDetail, setShowDetail] = useState(false);
  const recColors: Record<string, string> = {
    strong_buy: 'bg-red-500 text-white',
    buy: 'bg-red-100 text-red-700',
    hold: 'bg-gray-100 text-gray-700',
    sell: 'bg-green-100 text-green-700',
    strong_sell: 'bg-green-500 text-white',
  };
  const recLabels: Record<string, string> = {
    strong_buy: '强烈买入',
    buy: '买入',
    hold: '持有',
    sell: '卖出',
    strong_sell: '强烈卖出',
  };
  const trendIcons = {
    up: <TrendingUp className="text-red-500" size={20} />,
    down: <TrendingDown className="text-green-500" size={20} />,
    sideways: <Minus className="text-gray-500" size={20} />,
  };

  const mainTrend = strategy.trendProbabilities.find(p => p.direction === strategy.trend)!;

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
      {/* 头部 */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-gray-900">{strategy.name}</h3>
            <span className="text-xs text-gray-500">{strategy.code}</span>
            <span className={clsx('text-xs px-1.5 py-0.5 rounded', MARKET_COLORS[strategy.market])}>
              {MARKET_LABELS[strategy.market]}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-lg font-bold">{strategy.price.toFixed(2)}</span>
            <span className={clsx('text-sm', strategy.changePercent > 0 ? 'text-red-500' : strategy.changePercent < 0 ? 'text-green-500' : 'text-gray-500')}>
              {strategy.changePercent > 0 ? '+' : ''}{strategy.changePercent.toFixed(2)}%
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {trendIcons[strategy.trend]}
          <span className={clsx('text-xs px-2 py-1 rounded font-medium', recColors[strategy.recommendation])}>
            {recLabels[strategy.recommendation]}
          </span>
        </div>
      </div>

      {/* 走势概率 */}
      <div className="bg-gray-50 rounded-lg p-3 mb-3">
        <div className="text-xs font-medium text-gray-500 mb-2">走势概率分析</div>
        <div className="grid grid-cols-3 gap-3">
          {strategy.trendProbabilities.map((tp) => (
            <div key={tp.direction} className="text-center">
              <div className={clsx(
                'text-lg font-bold',
                tp.direction === 'up' && 'text-red-500',
                tp.direction === 'down' && 'text-green-500',
                tp.direction === 'sideways' && 'text-gray-500'
              )}>
                {tp.probability}%
              </div>
              <div className="text-xs text-gray-500">
                {tp.direction === 'up' ? '上涨' : tp.direction === 'down' ? '下跌' : '震荡'}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">建议操作：</span>
            <span className={clsx(
              'font-medium',
              mainTrend.action === 'buy' && 'text-red-600',
              mainTrend.action === 'sell' && 'text-green-600',
              mainTrend.action === 'hold' && 'text-gray-600',
              mainTrend.action === 'wait' && 'text-blue-600'
            )}>
              {mainTrend.actionDesc}
            </span>
          </div>
        </div>
      </div>

      {/* 技术指标 */}
      <div className="grid grid-cols-2 gap-2 text-sm mb-3">
        <div className="bg-gray-50 rounded p-2">
          <span className="text-gray-500">RSI</span>
          <span className="float-right font-medium">{strategy.indicators.rsi.toFixed(1)}</span>
        </div>
        <div className="bg-gray-50 rounded p-2">
          <span className="text-gray-500">MACD</span>
          <span className={clsx('float-right font-medium', strategy.indicators.macd.histogram > 0 ? 'text-red-500' : 'text-green-500')}>
            {strategy.indicators.macd.histogram.toFixed(2)}
          </span>
        </div>
      </div>

      {/* 展开/收起详情 */}
      <button onClick={() => setShowDetail(!showDetail)} className="text-sm text-blue-600 hover:text-blue-800 mb-2">
        {showDetail ? '收起详情 ▲' : '查看详细策略 ▼'}
      </button>

      {showDetail && (
        <div className="border-t border-gray-100 pt-3 space-y-3">
          {/* 详细概率分析 */}
          <div>
            <div className="text-xs font-medium text-gray-500 mb-2">详细概率分析</div>
            {strategy.trendProbabilities.map((tp) => (
              <TrendProbBar key={tp.direction} direction={tp.direction} probability={tp.probability} reason={tp.reason} />
            ))}
          </div>

          {/* 目标价/止损价 */}
          <div className="grid grid-cols-2 gap-2">
            {strategy.trendProbabilities.find(p => p.direction === 'up')?.targetPrice && (
              <div className="bg-red-50 rounded p-2">
                <div className="text-xs text-gray-500">目标价（上涨）</div>
                <div className="font-medium text-red-600">
                  {strategy.trendProbabilities.find(p => p.direction === 'up')?.targetPrice}
                </div>
              </div>
            )}
            {strategy.trendProbabilities.find(p => p.direction === 'up')?.stopLoss && (
              <div className="bg-green-50 rounded p-2">
                <div className="text-xs text-gray-500">止损价</div>
                <div className="font-medium text-green-600">
                  {strategy.trendProbabilities.find(p => p.direction === 'up')?.stopLoss}
                </div>
              </div>
            )}
          </div>

          {/* 策略建议 */}
          <div>
            <div className="text-xs font-medium text-gray-500 mb-2">策略建议</div>
            <div className="space-y-2">
              <div className="flex items-start gap-2 p-2 bg-red-50 rounded">
                <Zap size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-sm font-medium text-red-700">{strategy.strategies.aggressive.action}</div>
                  <div className="text-xs text-gray-600">{strategy.strategies.aggressive.reason}</div>
                  <div className="text-xs text-gray-400">风险：{strategy.strategies.aggressive.risk}</div>
                </div>
              </div>
              <div className="flex items-start gap-2 p-2 bg-blue-50 rounded">
                <Target size={16} className="text-blue-500 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-sm font-medium text-blue-700">{strategy.strategies.moderate.action}</div>
                  <div className="text-xs text-gray-600">{strategy.strategies.moderate.reason}</div>
                  <div className="text-xs text-gray-400">风险：{strategy.strategies.moderate.risk}</div>
                </div>
              </div>
              <div className="flex items-start gap-2 p-2 bg-green-50 rounded">
                <Shield size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-sm font-medium text-green-700">{strategy.strategies.conservative.action}</div>
                  <div className="text-xs text-gray-600">{strategy.strategies.conservative.reason}</div>
                  <div className="text-xs text-gray-400">风险：{strategy.strategies.conservative.risk}</div>
                </div>
              </div>
            </div>
          </div>

          {/* 信号 */}
          <div>
            <div className="text-xs font-medium text-gray-500 mb-2">技术信号</div>
            <div className="flex flex-wrap gap-1">
              {strategy.signals.slice(0, 4).map((signal, idx) => (
                <span key={idx} className={clsx(
                  'text-xs px-2 py-0.5 rounded',
                  signal.type === 'buy' && 'bg-red-100 text-red-700',
                  signal.type === 'sell' && 'bg-green-100 text-green-700',
                  signal.type === 'hold' && 'bg-gray-100 text-gray-600'
                )}>
                  {signal.reason}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 摘要 */}
      <p className="text-sm text-gray-600 pt-2 border-t border-gray-100">{strategy.summary}</p>
    </div>
  );
}

export default function StrategyPage() {
  const [activeMarket, setActiveMarket] = useState<keyof typeof MARKETS>('all');

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['strategyDashboard'],
    queryFn: getStrategyDashboard,
    refetchInterval: 60000,
  });

  const filteredIndexes = data?.data?.indexes?.filter((index) => {
    if (activeMarket === 'all') return true;
    return MARKETS[activeMarket].codes.includes(index.market);
  }) || [];

  const filteredStrategies = data?.data?.watchlist?.filter((strategy) => {
    if (activeMarket === 'all') return true;
    return MARKETS[activeMarket].codes.includes(strategy.market);
  }) || [];

  return (
    <div className="min-h-screen">
      <Header />
      <Sidebar />

      <main className="pt-14 lg:pl-64">
        <div className="p-4 md:p-6">
          {/* 页面标题 */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">策略看板</h1>
              <p className="text-gray-600 mt-1">技术分析与趋势预测</p>
            </div>
            <button onClick={() => refetch()} disabled={isFetching} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2">
              <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
              刷新
            </button>
          </div>

          {/* 市场筛选 */}
          <div className="flex items-center gap-2 mb-6">
            {(Object.keys(MARKETS) as Array<keyof typeof MARKETS>).map((key) => (
              <button key={key} onClick={() => setActiveMarket(key)} className={clsx(
                'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                activeMarket === key ? `${MARKETS[key].color} text-white` : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              )}>
                {MARKETS[key].label}
              </button>
            ))}
          </div>

          {/* 提示信息 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="text-blue-500 mt-0.5" size={20} />
              <div className="text-sm text-blue-700">
                <p className="font-medium mb-1">策略说明</p>
                <ul className="list-disc list-inside space-y-1 text-blue-600">
                  <li>走势概率基于技术指标综合计算，包含上涨/下跌/震荡三种情景</li>
                  <li>提供激进/稳健/保守三种策略建议，请根据自身风险偏好选择</li>
                  <li>点击"查看详细策略"可展开更多分析内容</li>
                </ul>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="text-center py-12 text-gray-400">加载中...</div>
          ) : (
            <>
              {/* 指数行情 */}
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <BarChart3 size={20} />
                  {activeMarket === 'all' ? '主要指数' : `${MARKETS[activeMarket].label}指数`}
                </h2>
                {filteredIndexes.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3">
                    {filteredIndexes.map((index) => (
                      <IndexCard key={index.code} index={index} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-gray-50 rounded-lg text-gray-400">
                    暂无{MARKETS[activeMarket].label}指数数据
                  </div>
                )}
              </div>

              {/* 市场情绪 */}
              {activeMarket === 'all' && data?.data?.marketSentiment && (
                <div className="mb-6">
                  <SentimentIndicator sentiment={data.data.marketSentiment} />
                </div>
              )}

              {/* 策略分析 */}
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <TrendingUp size={20} />
                  {activeMarket === 'all' ? '关注股票策略分析' : `${MARKETS[activeMarket].label}策略分析`}
                </h2>

                {filteredStrategies.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                    {filteredStrategies.map((strategy) => (
                      <StrategyCard key={strategy.code} strategy={strategy} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <TrendingUp className="mx-auto text-gray-300 mb-4" size={48} />
                    <p className="text-gray-400 mb-2">暂无{activeMarket !== 'all' ? MARKETS[activeMarket].label : ''}股票策略分析</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
