import mongoose from 'mongoose';

/**
 * K线数据模型
 */
const KlineSchema = new mongoose.Schema({
  code: { type: String, required: true, index: true },
  name: { type: String },
  market: { type: String, enum: ['sh', 'sz', 'hk', 'us'] as const, default: 'sh' },
  date: { type: String, required: true },
  open: { type: Number, required: true },
  high: { type: Number, required: true },
  low: { type: Number, required: true },
  close: { type: Number, required: true },
  volume: { type: Number, default: 0 },
  amount: { type: Number, default: 0 }, // 成交额
  turnover: { type: Number }, // 换手率
  // 复权价格
  openAdj: { type: Number },
  closeAdj: { type: Number },
  highAdj: { type: Number },
  lowAdj: { type: Number },
}, {
  timestamps: true,
});

// 复合索引
KlineSchema.index({ code: 1, date: -1 });
KlineSchema.index({ code: 1, date: 1 }, { unique: true });

/**
 * 实时行情快照模型
 */
const QuoteSnapshotSchema = new mongoose.Schema({
  code: { type: String, required: true, index: true },
  name: { type: String },
  market: { type: String, enum: ['sh', 'sz', 'hk', 'us'] as const, default: 'sh' },
  price: { type: Number, required: true },
  preClose: { type: Number }, // 昨收
  open: { type: Number },
  high: { type: Number },
  low: { type: Number },
  volume: { type: Number, default: 0 },
  amount: { type: Number, default: 0 },
  change: { type: Number, default: 0 },
  changePercent: { type: Number, default: 0 },
  // 五档
  bid1: { type: Number },
  bid1Vol: { type: Number },
  bid2: { type: Number },
  bid2Vol: { type: Number },
  bid3: { type: Number },
  bid3Vol: { type: Number },
  bid4: { type: Number },
  bid4Vol: { type: Number },
  bid5: { type: Number },
  bid5Vol: { type: Number },
  ask1: { type: Number },
  ask1Vol: { type: Number },
  ask2: { type: Number },
  ask2Vol: { type: Number },
  ask3: { type: Number },
  ask3Vol: { type: Number },
  ask4: { type: Number },
  ask4Vol: { type: Number },
  ask5: { type: Number },
  ask5Vol: { type: Number },
  snapshotTime: { type: Date, default: Date.now },
}, {
  timestamps: true,
});

QuoteSnapshotSchema.index({ code: 1, snapshotTime: -1 });

/**
 * 分时数据模型
 */
const TickDataSchema = new mongoose.Schema({
  code: { type: String, required: true, index: true },
  time: { type: String, required: true }, // 格式: "09:30"
  price: { type: Number, required: true },
  volume: { type: Number, default: 0 },
  amount: { type: Number, default: 0 },
  avgPrice: { type: Number }, // 均价
  date: { type: String, required: true }, // 格式: "2024-01-01"
}, {
  timestamps: true,
});

TickDataSchema.index({ code: 1, date: 1, time: 1 });

// 导出模型
export const KlineModel = mongoose.model('Kline', KlineSchema);
export const QuoteSnapshotModel = mongoose.model('QuoteSnapshot', QuoteSnapshotSchema);
export const TickDataModel = mongoose.model('TickData', TickDataSchema);

export type KlineDocument = mongoose.Document & typeof KlineSchema.paths;
export type QuoteSnapshotDocument = mongoose.Document & typeof QuoteSnapshotSchema.paths;
export type TickDataDocument = mongoose.Document & typeof TickDataSchema.paths;
