'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Newspaper,
  TrendingUp,
  Search,
  Zap,
  LineChart,
  Settings
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import clsx from 'clsx';

const navItems = [
  { href: '/', icon: Home, label: '首页' },
  { href: '/news', icon: Newspaper, label: '全部资讯' },
  { href: '/recommend', icon: TrendingUp, label: '股票推荐' },
  { href: '/strategy', icon: LineChart, label: '策略看板' },
  { href: '/settings', icon: Settings, label: '爬虫设置' },
  { href: '/search', icon: Search, label: '搜索' },
];

const sources = [
  { id: 'xueqiu', name: '雪球', color: 'bg-blue-500' },
  { id: 'sina', name: '新浪财经', color: 'bg-red-500' },
  { id: 'eastmoney', name: '东方财富', color: 'bg-orange-500' },
  { id: 'stcn', name: '证券时报', color: 'bg-green-500' },
];

const markets = [
  { id: 'sh', name: '沪市', color: 'bg-red-500' },
  { id: 'sz', name: '深市', color: 'bg-blue-500' },
  { id: 'hk', name: '港股', color: 'bg-green-500' },
  { id: 'us', name: '美股', color: 'bg-purple-500' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, setSidebarOpen } = useAppStore();

  return (
    <>
      {/* 移动端遮罩 */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* 侧边栏 */}
      <aside
        className={clsx(
          'fixed top-14 left-0 bottom-0 w-64 bg-white border-r border-gray-200 z-40 transition-transform duration-300',
          'lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="p-4 h-full overflow-y-auto">
          {/* 导航菜单 */}
          <nav className="space-y-1 mb-6">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={clsx(
                    'flex items-center gap-3 px-3 py-2 rounded-lg transition-colors',
                    isActive
                      ? 'bg-primary-50 text-primary-600 font-medium'
                      : 'text-gray-600 hover:bg-gray-100'
                  )}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* 数据源 */}
          <div className="mb-6">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-3">
              数据源
            </h3>
            <div className="space-y-1">
              {sources.map((source) => (
                <Link
                  key={source.id}
                  href={`/news?source=${source.id}`}
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  <div className={clsx('w-2 h-2 rounded-full', source.color)} />
                  <span className="text-sm">{source.name}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* 市场分类 */}
          <div className="mb-6">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-3">
              市场分类
            </h3>
            <div className="space-y-1">
              {markets.map((market) => (
                <Link
                  key={market.id}
                  href={`/news?market=${market.id}`}
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  <div className={clsx('w-2 h-2 rounded-full', market.color)} />
                  <span className="text-sm">{market.name}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* 快捷操作 */}
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-3">
              快捷操作
            </h3>
            <Link
              href="/recommend"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <Zap size={20} className="text-yellow-500" />
              <span className="text-sm">生成推荐</span>
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
