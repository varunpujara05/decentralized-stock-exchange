import { SmartContract } from './base';
import type { Transaction } from '../blockchain';

interface MarketInitData {
  marketName: string;
  tradingFee: number;
  adminAddress: string;
}

export class MarketInitializationContract extends SmartContract {
  private isInitialized: boolean = false;
  private marketData: MarketInitData | null = null;
  
  validateTransaction(transaction: Transaction): boolean {
    if (this.isInitialized) {
      console.error("Market already initialized");
      return false;
    }
    
    if (!transaction.contractData) {
      console.error("Missing contract data");
      return false;
    }
    
    const data = transaction.contractData as MarketInitData;
    
    if (!data.marketName || !data.adminAddress || data.tradingFee === undefined) {
      console.error("Missing required fields in market initialization");
      return false;
    }
    
    if (data.tradingFee < 0 || data.tradingFee > 0.1) {
      console.error("Trading fee must be between 0% and 10%");
      return false;
    }
    
    return true;
  }
  
  executeTransaction(transaction: Transaction): boolean {
    if (!this.validateTransaction(transaction)) {
      return false;
    }
    
    // Set market as initialized
    this.isInitialized = true;
    this.marketData = transaction.contractData as MarketInitData;
    
    console.log(`Market ${this.marketData.marketName} initialized successfully`);
    console.log(`Trading fee: ${this.marketData.tradingFee * 100}%`);
    console.log(`Admin address: ${this.marketData.adminAddress}`);
    
    return true;
  }
  
  getContractType(): string {
    return 'MARKET_INIT';
  }
  
  isMarketInitialized(): boolean {
    return this.isInitialized;
  }
  
  getMarketData(): MarketInitData | null {
    return this.marketData;
  }
}
