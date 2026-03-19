import type { Metadata } from 'next';
import { Providers } from '@/components';
import './globals.css';

export const metadata: Metadata = {
  title: '炒股资讯 - 智能股票资讯聚合平台',
  description: '多平台股票资讯一站式获取，AI驱动的智能分析和股票推荐',
  keywords: ['股票', '资讯', '投资', '财经', '推荐'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-gray-50">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
