import { Blockchain } from './blockchain';
import { StockExchange, type UserHolding, type Stock } from './stock';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const BLOCKCHAIN_FILE = path.join(DATA_DIR, 'blockchain.json');
const HOLDINGS_FILE = path.join(DATA_DIR, 'holdings.json');
const STOCKS_FILE = path.join(DATA_DIR, 'stocks.json');

export class BlockchainStorage {
  private blockchain: Blockchain;
  private stockExchange?: StockExchange;
  
  constructor(blockchain: Blockchain, stockExchange?: StockExchange) {
    this.blockchain = blockchain;
    this.stockExchange = stockExchange;
    this.ensureDataDirectory();
  }
  
  setStockExchange(stockExchange: StockExchange): void {
    this.stockExchange = stockExchange;
  }
  
  private ensureDataDirectory(): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }
  
  saveBlockchain(): void {
    const data = {
      chain: this.blockchain.getChain(),
      pendingTransactions: this.blockchain.getPendingTransactions()
    };
    
    fs.writeFileSync(BLOCKCHAIN_FILE, JSON.stringify(data, null, 2));
  }
  
  saveStocks(): void {
    if (!this.stockExchange) return;
    const stocks = this.stockExchange.getAllStocks();
    fs.writeFileSync(STOCKS_FILE, JSON.stringify(stocks, null, 2));
  }

  saveUserHoldings(): void {
    if (!this.stockExchange) {
      console.error("Stock exchange not set, can't save user holdings");
      return;
    }
    
    const allHoldings = this.stockExchange.getAllUserHoldings();
    fs.writeFileSync(HOLDINGS_FILE, JSON.stringify(allHoldings, null, 2));
  }
  
  saveAll(): void {
    this.saveBlockchain();
    this.saveUserHoldings();
    this.saveStocks();
  }
  
  loadBlockchain(): Blockchain | null {
    if (!fs.existsSync(BLOCKCHAIN_FILE)) {
      return null;
    }
    
    try {
      const rawData = fs.readFileSync(BLOCKCHAIN_FILE, 'utf-8');
      const data = JSON.parse(rawData);
      
      const newBlockchain = new Blockchain();
      
      // Clear the genesis block that was automatically created
      Object.defineProperty(newBlockchain, 'chain', { 
        value: data.chain,
        writable: true 
      });
      
      Object.defineProperty(newBlockchain, 'pendingTransactions', { 
        value: data.pendingTransactions,
        writable: true 
      });
      
      return newBlockchain;
    } catch (error) {
      console.error('Failed to load blockchain data:', error);
      return null;
    }
  }
  
  loadStocks(): Stock[] | null {
    if (!fs.existsSync(STOCKS_FILE)) {
      return null;
    }
    try {
      const raw = fs.readFileSync(STOCKS_FILE, 'utf-8');
      const stocks = JSON.parse(raw) as Stock[];
      return stocks;
    } catch (error) {
      console.error('Failed to load stocks data:', error);
      return null;
    }
  }

  loadUserHoldings(): Map<string, UserHolding[]> | null {
    if (!fs.existsSync(HOLDINGS_FILE)) {
      return null;
    }
    
    try {
      const rawData = fs.readFileSync(HOLDINGS_FILE, 'utf-8');
      const data = JSON.parse(rawData) as Record<string, UserHolding[]>;
      
      const userHoldings = new Map<string, UserHolding[]>();
      for (const [address, holdings] of Object.entries(data)) {
        userHoldings.set(address, holdings);
      }
      
      return userHoldings;
    } catch (error) {
      console.error('Failed to load user holdings data:', error);
      return null;
    }
  }
}
