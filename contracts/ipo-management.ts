import { SmartContract } from './base';
import type { Transaction } from '../blockchain';

interface IPOData {
  symbol: string;
  sharesOffered: number;
  pricePerShare: number;
  startTime: number;
  endTime: number;
  companyAddress: string;
  minShares?: number;
  maxSharesPerBuyer?: number;
}

interface IPOPurchaseData {
  symbol: string;
  sharesPurchased: number;
}

export class IPOManagementContract extends SmartContract {
  private activeIPOs: Map<string, IPOData> = new Map();
  
  validateTransaction(transaction: Transaction): boolean {
    // Check if this is an IPO creation or purchase
    if (!transaction.contractData) {
      console.error("Missing contract data");
      return false;
    }
    
    if ('sharesOffered' in transaction.contractData) {
      // This is an IPO creation transaction
      return this.validateIPOCreation(transaction);
    } else if ('sharesPurchased' in transaction.contractData) {
      // This is an IPO purchase transaction
      return this.validateIPOPurchase(transaction);
    }
    
    console.error("Invalid IPO transaction data");
    return false;
  }
  
  private validateIPOCreation(transaction: Transaction): boolean {
    const data = transaction.contractData as IPOData;
    
    // Validate required fields
    if (!data.symbol || !data.companyAddress || 
        data.sharesOffered === undefined || data.pricePerShare === undefined ||
        data.startTime === undefined || data.endTime === undefined) {
      console.error("Missing required fields for IPO creation");
      return false;
    }
    
    // Check that the stock exists
    const stock = this.stockExchange.getStock(data.symbol);
    if (!stock) {
      console.error(`Stock ${data.symbol} does not exist`);
      return false;
    }
    
    // Check that the sender is the company
    const holdings = this.stockExchange.getUserHoldings(transaction.from);
    const companyHolding = holdings.find(h => h.stockSymbol === data.symbol);
    
    if (!companyHolding || companyHolding.quantity < data.sharesOffered) {
      console.error("Sender does not own enough shares to create IPO");
      return false;
    }
    
    // Check that IPO isn't already active for this stock
    if (this.activeIPOs.has(data.symbol)) {
      console.error(`IPO for ${data.symbol} is already active`);
      return false;
    }
    
    // Validate timing
    const now = Date.now();
    if (data.startTime <= now || data.endTime <= data.startTime) {
      console.error("IPO must start in the future and end after start");
      return false;
    }
    
    // Validate pricing and shares
    if (data.pricePerShare <= 0 || data.sharesOffered <= 0) {
      console.error("IPO price and shares must be positive");
      return false;
    }
    
    return true;
  }
  
  private validateIPOPurchase(transaction: Transaction): boolean {
    const data = transaction.contractData as IPOPurchaseData;
    
    // Check that the IPO exists and is active
    const ipo = this.activeIPOs.get(data.symbol);
    if (!ipo) {
      console.error(`No active IPO for ${data.symbol}`);
      return false;
    }
    
    const now = Date.now();
    if (now < ipo.startTime || now > ipo.endTime) {
      console.error(`IPO for ${data.symbol} is not currently active`);
      return false;
    }
    
    // Check that there are enough shares left
    if (data.sharesPurchased > ipo.sharesOffered) {
      console.error("Not enough shares available in the IPO");
      return false;
    }
    
    // Check minimum shares if configured
    if (ipo.minShares && data.sharesPurchased < ipo.minShares) {
      console.error(`Must purchase at least ${ipo.minShares} shares`);
      return false;
    }
    
    // Check maximum shares per buyer if configured
    if (ipo.maxSharesPerBuyer && data.sharesPurchased > ipo.maxSharesPerBuyer) {
      console.error(`Cannot purchase more than ${ipo.maxSharesPerBuyer} shares`);
      return false;
    }
    
    return true;
  }
  
  executeTransaction(transaction: Transaction): boolean {
    if (!this.validateTransaction(transaction)) {
      return false;
    }
    
    // Handle IPO creation
    if ('sharesOffered' in transaction.contractData!) {
      const data = transaction.contractData as IPOData;
      this.activeIPOs.set(data.symbol, data);
      console.log(`IPO created for ${data.symbol} with ${data.sharesOffered} shares at $${data.pricePerShare} each`);
      return true;
    } 
    // Handle IPO purchase
    else if ('sharesPurchased' in transaction.contractData!) {
      const data = transaction.contractData as IPOPurchaseData;
      const ipo = this.activeIPOs.get(data.symbol)!;
      
      // Transfer shares from company to buyer
      this.stockExchange.updateUserHoldings(
        ipo.companyAddress,
        data.symbol,
        -data.sharesPurchased
      );
      
      this.stockExchange.updateUserHoldings(
        transaction.from,
        data.symbol,
        data.sharesPurchased
      );
      
      // Update IPO shares available
      ipo.sharesOffered -= data.sharesPurchased;
      if (ipo.sharesOffered <= 0) {
        this.activeIPOs.delete(data.symbol);
      } else {
        this.activeIPOs.set(data.symbol, ipo);
      }
      
      console.log(`${transaction.from} purchased ${data.sharesPurchased} shares of ${data.symbol} in IPO`);
      return true;
    }
    
    return false;
  }
  
  getContractType(): string {
    return 'IPO_MANAGEMENT';
  }
  
  getActiveIPOs(): IPOData[] {
    return Array.from(this.activeIPOs.values());
  }
}
