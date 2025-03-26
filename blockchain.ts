import crypto from 'crypto-js';

export interface Transaction {
  id: string;
  timestamp: number;
  from: string;
  to: string;
  stockSymbol: string;
  quantity: number;
  price: number;
}

export interface Block {
  index: number;
  timestamp: number;
  transactions: Transaction[];
  previousHash: string;
  hash: string;
  nonce: number;
}

export class Blockchain {
  private chain: Block[];
  private difficulty: number;
  private pendingTransactions: Transaction[];
  
  constructor(difficulty: number = 2) {
    this.chain = [];
    this.difficulty = difficulty;
    this.pendingTransactions = [];
    
    // Genesis block
    this.createGenesisBlock();
  }
  
  private createGenesisBlock(): void {
    const genesisBlock: Block = {
      index: 0,
      timestamp: Date.now(),
      transactions: [],
      previousHash: '0',
      hash: '0',
      nonce: 0
    };
    
    genesisBlock.hash = this.calculateHash(genesisBlock);
    this.chain.push(genesisBlock);
  }
  
  private calculateHash(block: Omit<Block, 'hash'>): string {
    return crypto.SHA256(
      block.index + 
      block.timestamp + 
      JSON.stringify(block.transactions) + 
      block.previousHash + 
      block.nonce
    ).toString();
  }
  
  private getLatestBlock(): Block {
    if (this.chain.length === 0) {
      throw new Error("Blockchain is empty!");
    }
    return this.chain[this.chain.length - 1]!;
  }
  
  createTransaction(from: string, to: string, stockSymbol: string, quantity: number, price: number): Transaction {
    const transaction: Transaction = {
      id: crypto.SHA256(Date.now().toString() + from + to + stockSymbol + quantity + price).toString(),
      timestamp: Date.now(),
      from,
      to,
      stockSymbol,
      quantity,
      price
    };
    
    this.pendingTransactions.push(transaction);
    return transaction;
  }
  
  mineBlock(minerAddress: string): Block {
    const block: Omit<Block, 'hash'> = {
      index: this.getLatestBlock().index + 1,
      timestamp: Date.now(),
      transactions: this.pendingTransactions,
      previousHash: this.getLatestBlock().hash,
      nonce: 0
    };
    
    let hash = this.calculateHash(block);
    while (hash.substring(0, this.difficulty) !== Array(this.difficulty + 1).join('0')) {
      block.nonce++;
      hash = this.calculateHash(block);
    }
    
    const minedBlock: Block = {
      ...block,
      hash
    };
    
    this.chain.push(minedBlock);
    this.pendingTransactions = [];
    
    return minedBlock;
  }
  
  isChainValid(): boolean {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];
      
      if (!currentBlock || !previousBlock) {
        return false;
      }

      // Check hash
      if (currentBlock.hash !== this.calculateHash({
        index: currentBlock.index,
        timestamp: currentBlock.timestamp,
        transactions: currentBlock.transactions,
        previousHash: currentBlock.previousHash,
        nonce: currentBlock.nonce
      })) {
        return false;
      }
      
      // Check link
      if (currentBlock.previousHash !== previousBlock.hash) {
        return false;
      }
    }
    
    return true;
  }
  
  getPendingTransactions(): Transaction[] {
    return this.pendingTransactions;
  }
  
  getChain(): Block[] {
    return this.chain;
  }

  getTransactionHistory(stockSymbol?: string): Transaction[] {
    const transactions: Transaction[] = [];
    
    this.chain.forEach(block => {
      block.transactions.forEach(tx => {
        if (!stockSymbol || tx.stockSymbol === stockSymbol) {
          transactions.push(tx);
        }
      });
    });
    
    return transactions;
  }
}
