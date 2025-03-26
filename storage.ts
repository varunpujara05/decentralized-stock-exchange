import { Blockchain,  } from './blockchain';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const BLOCKCHAIN_FILE = path.join(DATA_DIR, 'blockchain.json');

export class BlockchainStorage {
  private blockchain: Blockchain;
  
  constructor(blockchain: Blockchain) {
    this.blockchain = blockchain;
    this.ensureDataDirectory();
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
}
