import mongoose, { Document, Schema, Model } from 'mongoose';

/**
 * 推荐记录接口
 */
export interface IRecommendation extends Document {
  stockCode: string;
  stockName: string;
  score: number;
  reasons: Array<{
    type: 'hot' | 'sentiment' | 'sector' | 'tech';
    description: string;
    newsIds: mongoose.Types.ObjectId[];
  }>;
  validUntil: Date;
  createdAt: Date;
}

/**
 * 推荐 Schema 定义
 */
const RecommendationSchema: Schema = new Schema(
  {
    stockCode: {
      type: String,
      required: true,
      index: true,
    },
    stockName: {
      type: String,
      required: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    reasons: [{
      type: {
        type: String,
        enum: ['hot', 'sentiment', 'sector', 'tech'],
        required: true,
      },
      description: {
        type: String,
        required: true,
      },
      newsIds: [{
        type: Schema.Types.ObjectId,
        ref: 'News',
      }],
    }],
    validUntil: {
      type: Date,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'recommendations',
  }
);

// 复合索引
RecommendationSchema.index({ score: -1, createdAt: -1 });
RecommendationSchema.index({ validUntil: 1 }, { expireAfterSeconds: 0 }); // TTL索引

export const Recommendation: Model<IRecommendation> = mongoose.model<IRecommendation>(
  'Recommendation',
  RecommendationSchema
);
