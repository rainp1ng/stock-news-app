/**
 * 分析模块 - 提供文本分析功能
 */

/**
 * 情感分析结果
 */
export interface SentimentResult {
  label: 'positive' | 'negative' | 'neutral';
  score: number; // 0-1
  confidence: number; // 0-1
}

/**
 * 关键词提取结果
 */
export interface KeywordResult {
  word: string;
  score: number;
  pos: string; // 词性
}

/**
 * 文本分析器基类
 */
export abstract class TextAnalyzer {
  /**
   * 生成摘要
   */
  abstract summarize(text: string, maxLength?: number): Promise<string>;

  /**
   * 情感分析
   */
  abstract analyzeSentiment(text: string): Promise<SentimentResult>;

  /**
   * 提取关键词
   */
  abstract extractKeywords(text: string, topN?: number): string[];

  /**
   * 识别股票代码
   */
  abstract extractStockCodes(text: string): Array<{ code: string; name?: string }>;
}

/**
 * 本地分析器实现（不依赖外部 API）
 */
export class LocalAnalyzer extends TextAnalyzer {
  // 常见股票代码模式
  private stockPatterns = [
    // A股代码：6位数字
    /\b(6\d{5}|0\d{5}|3\d{5})\b/g,
    // 带前缀的代码
    /(SH|SZ|sh|sz)(\d{6})/g,
  ];

  // 股票代码映射表（部分常见股票）
  private stockNameMap: Record<string, string> = {
    '600519': '贵州茅台',
    '000858': '五粮液',
    '601318': '中国平安',
    '600036': '招商银行',
    '000333': '美的集团',
    '002415': '海康威视',
    '300750': '宁德时代',
    '601012': '隆基绿能',
    '600900': '长江电力',
    '000651': '格力电器',
  };

  // 正面词汇
  private positiveWords = new Set([
    '上涨', '涨停', '大涨', '暴涨', '突破', '新高', '利好',
    '增长', '盈利', '增收', '超预期', '利好', '强劲',
    '突破', '上涨', '拉升', '走强', '反弹', '回暖',
  ]);

  // 负面词汇
  private negativeWords = new Set([
    '下跌', '跌停', '大跌', '暴跌', '新低', '利空',
    '亏损', '下降', '下滑', '不及预期', '利空', '疲软',
    '破位', '下跌', '跳水', '走弱', '回调', '低迷',
  ]);

  /**
   * 生成摘要
   */
  async summarize(text: string, maxLength = 100): Promise<string> {
    if (!text || text.length <= maxLength) {
      return text;
    }

    // 简单的摘要策略：取前N个字符
    // 实际应用中可以使用更复杂的算法或AI
    let summary = text.substring(0, maxLength);
    
    // 尝试在句号处截断
    const lastPeriod = summary.lastIndexOf('。');
    if (lastPeriod > maxLength * 0.6) {
      summary = summary.substring(0, lastPeriod + 1);
    } else {
      summary = summary + '...';
    }

    return summary;
  }

  /**
   * 情感分析
   */
  async analyzeSentiment(text: string): Promise<SentimentResult> {
    let positiveCount = 0;
    let negativeCount = 0;

    // 统计正负面词汇出现次数
    for (const word of this.positiveWords) {
      const matches = text.match(new RegExp(word, 'g'));
      if (matches) positiveCount += matches.length;
    }

    for (const word of this.negativeWords) {
      const matches = text.match(new RegExp(word, 'g'));
      if (matches) negativeCount += matches.length;
    }

    const total = positiveCount + negativeCount;
    
    if (total === 0) {
      return {
        label: 'neutral',
        score: 0.5,
        confidence: 0.3,
      };
    }

    const score = positiveCount / total;
    
    if (score > 0.6) {
      return {
        label: 'positive',
        score,
        confidence: Math.min(0.5 + total * 0.1, 0.95),
      };
    } else if (score < 0.4) {
      return {
        label: 'negative',
        score: 1 - score,
        confidence: Math.min(0.5 + total * 0.1, 0.95),
      };
    }

    return {
      label: 'neutral',
      score: 0.5,
      confidence: 0.4,
    };
  }

  /**
   * 提取关键词
   */
  extractKeywords(text: string, topN = 5): string[] {
    // 简单的关键词提取：基于词频
    const words = text.split(/[\s，。！？、；：""''（）【】《》\n]+/);
    
    const wordFreq: Record<string, number> = {};
    for (const word of words) {
      if (word.length >= 2 && word.length <= 10) {
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
    }

    // 过滤常见停用词
    const stopWords = new Set(['的', '了', '是', '在', '有', '和', '与', '等', '为', '对']);
    for (const stopWord of stopWords) {
      delete wordFreq[stopWord];
    }

    // 排序取前N个
    return Object.entries(wordFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([word]) => word);
  }

  /**
   * 识别股票代码
   */
  extractStockCodes(text: string): Array<{ code: string; name?: string }> {
    const results: Array<{ code: string; name?: string }> = [];
    const seen = new Set<string>();

    for (const pattern of this.stockPatterns) {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        let code = match[0];
        // 处理带前缀的情况
        if (match[2]) {
          code = match[2];
        }
        
        if (!seen.has(code) && this.isValidStockCode(code)) {
          seen.add(code);
          results.push({
            code,
            name: this.stockNameMap[code],
          });
        }
      }
    }

    return results;
  }

  /**
   * 验证股票代码是否有效
   */
  private isValidStockCode(code: string): boolean {
    // A股代码规则
    const firstChar = code.charAt(0);
    // 6开头：上海主板
    // 0开头：深圳主板
    // 3开头：创业板
    // 002开头：中小板
    return ['6', '0', '3'].includes(firstChar) && code.length === 6;
  }
}

// 导出默认分析器实例
export const textAnalyzer = new LocalAnalyzer();
