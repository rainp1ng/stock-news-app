import mongoose, { Document, Schema, Model } from 'mongoose';

/**
 * 股票文档接口
 */
export interface IStock extends Document {
  code: string;
  name: string;
  market: 'sh' | 'sz' | 'hk' | 'us';
  industry?: string;
  sector?: string;
  tags: string[];
  recommendScore: number;
  recommendReason?: string;
  lastUpdate: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 股票 Schema 定义
 */
const StockSchema: Schema = new Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      index: true,
    },
    market: {
      type: String,
      required: true,
      enum: ['sh', 'sz', 'hk', 'us'],
    },
    industry: {
      type: String,
      index: true,
    },
    sector: {
      type: String,
      index: true,
    },
    tags: [{
      type: String,
    }],
    recommendScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    recommendReason: {
      type: String,
    },
    lastUpdate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: 'stocks',
  }
);

// 复合索引
StockSchema.index({ recommendScore: -1 });
StockSchema.index({ sector: 1, recommendScore: -1 });

export const Stock: Model<IStock> = mongoose.model<IStock>('Stock', StockSchema);
