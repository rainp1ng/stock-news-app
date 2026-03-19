import mongoose from 'mongoose';
import { config } from '../config/index.js';

/**
 * 数据库连接服务
 */
class DatabaseService {
  private isConnected = false;

  /**
   * 连接 MongoDB
   */
  async connect(): Promise<void> {
    if (this.isConnected) {
      return;
    }

    try {
      await mongoose.connect(config.database.mongodb.uri, config.database.mongodb.options);
      
      this.isConnected = true;
      console.log('✅ MongoDB 连接成功');
      
      // 监听连接事件
      mongoose.connection.on('error', (error) => {
        console.error('❌ MongoDB 连接错误:', error);
      });
      
      mongoose.connection.on('disconnected', () => {
        console.warn('⚠️ MongoDB 连接断开');
        this.isConnected = false;
      });
      
    } catch (error) {
      console.error('❌ MongoDB 连接失败:', error);
      throw error;
    }
  }

  /**
   * 断开连接
   */
  async disconnect(): Promise<void> {
    if (!this.isConnected) {
      return;
    }

    await mongoose.disconnect();
    this.isConnected = false;
    console.log('📤 MongoDB 连接已关闭');
  }

  /**
   * 检查连接状态
   */
  isReady(): boolean {
    return this.isConnected && mongoose.connection.readyState === 1;
  }
}

export const databaseService = new DatabaseService();
