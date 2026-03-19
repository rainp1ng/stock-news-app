'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Header, Sidebar } from '@/components';
import { searchStocks, getStockDetail, getStockNews, Stock, News } from '@/services/api';
import { Search, TrendingUp, TrendingDown, Newspaper } from 'lucide-react';
import Link from 'next/link';
import NewsCard from '@/components/NewsCard';

export default function SearchPage() {
  const [keyword, setKeyword] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // 搜索股票
  const { data: searchResult, isLoading: searching, refetch } = useQuery({
    queryKey: ['searchStocks', searchTerm],
    queryFn: () => searchStocks(searchTerm, 10),
    enabled: !!searchTerm,
  });

  // 处理搜索
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (keyword.trim()) {
      setSearchTerm(keyword.trim());
    }
  };

  return (
    <div className="min-h-screen">
      <Header />
      <Sidebar />
      
      <main className="pt-14 lg:pl-64">
        <div className="p-4 md:p-6">
          {/* 页面标题 */}
          <h1 className="text-2xl font-bold text-gray-900 mb-6">搜索股票</h1>

          {/* 搜索框 */}
          <form onSubmit={handleSearch} className="mb-6">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="输入股票代码或名称..."
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary px-8"
              >
                搜索
              </button>
            </div>
          </form>

          {/* 搜索结果 */}
          {searching ? (
            <div className="text-center py-12 text-gray-400">搜索中...</div>
          ) : searchResult?.data?.length ? (
            <div className="space-y-4">
              <p className="text-sm text-gray-500">
                找到 {searchResult.data.length} 只股票
              </p>
              
              <div className="grid gap-4">
                {searchResult.data.map((stock) => (
                  <StockCard key={stock._id} stock={stock} />
                ))}
              </div>
            </div>
          ) : searchTerm ? (
            <div className="text-center py-12 text-gray-400">
              未找到相关股票
            </div>
          ) : (
            <div className="text-center py-12 text-gray-400">
              请输入股票代码或名称进行搜索
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// 股票卡片组件
function StockCard({ stock }: { stock: Stock }) {
  const [showNews, setShowNews] = useState(false);
  
  // 获取股票相关资讯
  const { data: newsData, isLoading: newsLoading } = useQuery({
    queryKey: ['stockNews', stock.code],
    queryFn: () => getStockNews(stock.code, 5),
    enabled: showNews,
  });

  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <Link 
          href={`/stock/${stock.code}`}
          className="flex-1"
        >
          <div className="flex items-center gap-3">
            <div>
              <h3 className="font-bold text-lg text-gray-900 hover:text-primary-600 transition-colors">
                {stock.name}
              </h3>
              <p className="text-sm text-gray-500">
                {stock.market === 'sh' ? '上海' : '深圳'} · {stock.code}
              </p>
            </div>
          </div>
        </Link>
        
        <div className="text-right">
          <div className={`text-xl font-bold ${
            stock.recommendScore >= 60 ? 'text-rise' : 
            stock.recommendScore >= 40 ? 'text-orange-500' : 'text-gray-500'
          }`}>
            {stock.recommendScore || '-'}
          </div>
          <p className="text-xs text-gray-400">推荐指数</p>
        </div>
      </div>

      {/* 行业标签 */}
      {stock.industry && (
        <div className="mt-3">
          <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded">
            {stock.industry}
          </span>
          {stock.sector && (
            <span className="text-xs px-2 py-1 bg-primary-50 text-primary-600 rounded ml-2">
              {stock.sector}
            </span>
          )}
        </div>
      )}

      {/* 查看资讯按钮 */}
      <button
        onClick={() => setShowNews(!showNews)}
        className="mt-3 flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700"
      >
        <Newspaper size={14} />
        {showNews ? '收起资讯' : '查看相关资讯'}
      </button>

      {/* 相关资讯 */}
      {showNews && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          {newsLoading ? (
            <p className="text-sm text-gray-400">加载中...</p>
          ) : newsData?.data?.length ? (
            <div className="space-y-3">
              {newsData.data.map((news) => (
                <Link 
                  key={news._id}
                  href={`/news/${news._id}`}
                  className="block text-sm text-gray-600 hover:text-primary-600"
                >
                  • {news.title}
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">暂无相关资讯</p>
          )}
        </div>
      )}
    </div>
  );
}
