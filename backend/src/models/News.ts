import mongoose, { Document, Schema, Model } from 'mongoose';

/**
 * 资讯文档接口
 */
export interface INews extends Document {
  title: string;
  content: string;
  summary?: string;
  source: string;
  sourceUrl: string;
  publishTime: Date;
  crawlTime: Date;
  keywords: string[];
  sentiment?: {
    label: 'positive' | 'negative' | 'neutral';
    score: number;
  };
  relatedStocks: Array<{
    code: string;
    name: string;
    relevance: number;
  }>;
  category?: string;
  market?: 'sh' | 'sz' | 'hk' | 'us';
  viewCount: number;
  isHot: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 资讯 Schema 定义
 */
const NewsSchema: Schema = new Schema(
  {
    title: {
      type: String,
      required: true,
      index: true,
    },
    content: {
      type: String,
      required: true,
    },
    summary: {
      type: String,
      maxlength: 200,
    },
    source: {
      type: String,
      required: true,
      enum: ['xueqiu', 'sina', 'eastmoney', 'stcn'],
      index: true,
    },
    sourceUrl: {
      type: String,
      required: true,
      unique: true,
    },
    publishTime: {
      type: Date,
      required: true,
      index: true,
    },
    crawlTime: {
      type: Date,
      required: true,
      default: Date.now,
    },
    keywords: [{
      type: String,
      index: true,
    }],
    sentiment: {
      label: {
        type: String,
        enum: ['positive', 'negative', 'neutral'],
      },
      score: {
        type: Number,
        min: 0,
        max: 1,
      },
    },
    relatedStocks: [{
      code: { type: String, required: true },
      name: { type: String, required: true },
      relevance: { type: Number, default: 0.5 },
    }],
    category: {
      type: String,
      index: true,
    },
    market: {
      type: String,
      enum: ['sh', 'sz', 'hk', 'us'],
      index: true,
    },
    viewCount: {
      type: Number,
      default: 0,
    },
    isHot: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'news',
  }
);

// 创建复合索引
NewsSchema.index({ source: 1, publishTime: -1 });
NewsSchema.index({ isHot: 1, publishTime: -1 });
NewsSchema.index({ 'relatedStocks.code': 1 });

// 文本索引，支持全文搜索
NewsSchema.index({ title: 'text', content: 'text' });

export const News: Model<INews> = mongoose.model<INews>('News', NewsSchema);
