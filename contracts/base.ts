import type { Transaction } from '../blockchain';
import type { StockExchange } from '../stock';

export abstract class SmartContract {
  protected blockchain: any;
  protected stockExchange: StockExchange;
  
  constructor(blockchain: any, stockExchange: StockExchange) {
    this.blockchain = blockchain;
    this.stockExchange = stockExchange;
  }
  
  abstract validateTransaction(transaction: Transaction): boolean;
  abstract executeTransaction(transaction: Transaction): boolean;
  abstract getContractType(): string;
}
