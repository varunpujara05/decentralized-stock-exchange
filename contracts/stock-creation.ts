import { SmartContract } from './base';
import type { Transaction } from '../blockchain';
import type { Stock } from '../stock';

interface StockCreationData {
  companyName: string;
  symbol: string;
  initialPrice: number;
  totalShares: number;
  companyAddress: string;
  description?: string;
}

export class StockCreationContract extends SmartContract {
  validateTransaction(transaction: Transaction): boolean {
    if (!transaction.contractData) {
      console.error("Missing contract data");
      return false;
    }
    
    const data = transaction.contractData as StockCreationData;
    
    // Validate required fields
    if (!data.companyName || !data.symbol || !data.companyAddress || 
        data.initialPrice === undefined || data.totalShares === undefined) {
      console.error("Missing required fields for stock creation");
      return false;
    }
    
    // Validate symbol format (uppercase, 1-5 chars)
    if (!/^[A-Z]{1,5}$/.test(data.symbol)) {
      console.error("Stock symbol must be 1-5 uppercase letters");
      return false;
    }
    
    // Check for duplicate stock symbols
    const existingStock = this.stockExchange.getStock(data.symbol);
    if (existingStock) {
      console.error(`Stock symbol ${data.symbol} already exists`);
      return false;
    }
    
    // Validate initial price and shares
    if (data.initialPrice <= 0 || data.totalShares <= 0) {
      console.error("Initial price and total shares must be positive");
      return false;
    }
    
    return true;
  }
  
  executeTransaction(transaction: Transaction): boolean {
    if (!this.validateTransaction(transaction)) {
      return false;
    }
    
    const data = transaction.contractData as StockCreationData;
    
    // Create the stock in the exchange
    this.stockExchange.addStock({
      symbol: data.symbol,
      name: data.companyName,
      currentPrice: data.initialPrice,
      totalShares: data.totalShares,
      availableShares: data.totalShares
    });
    
    // Assign initial shares to the company address
    this.stockExchange.updateUserHoldings(
      data.companyAddress,
      data.symbol,
      data.totalShares
    );
    
    console.log(`Stock ${data.symbol} created successfully for ${data.companyName}`);
    
    return true;
  }
  
  getContractType(): string {
    return 'STOCK_CREATION';
  }
}
