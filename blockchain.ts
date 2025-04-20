import crypto from "crypto-js";
import { SmartContract } from "./contracts/base";

// Mempool to hold unmined transactions
export class Mempool {
  private pool: Transaction[] = [];
  addTransaction(tx: Transaction): void {
    this.pool.push(tx);
  }
  getTransactions(): Transaction[] {
    return this.pool;
  }
  clear(): void {
    this.pool = [];
  }
  removeTransaction(id: string): boolean {
    const i = this.pool.findIndex((t) => t.id === id);
    if (i < 0) return false;
    this.pool.splice(i, 1);
    return true;
  }
}

export interface Transaction {
  id: string;
  timestamp: number;
  from: string;
  to: string;
  stockSymbol: string;
  quantity: number;
  price: number;
  contractType?: string;
  contractData?: Record<string, any>;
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
  private mempool: Mempool;
  private contracts: Map<string, SmartContract> = new Map();

  constructor(difficulty: number = 2) {
    this.chain = [];
    this.difficulty = difficulty;
    this.mempool = new Mempool();

    // Genesis block
    this.createGenesisBlock();
  }

  private createGenesisBlock(): void {
    const genesisBlock: Block = {
      index: 0,
      timestamp: Date.now(),
      transactions: [],
      previousHash: "0",
      hash: "0",
      nonce: 0,
    };

    genesisBlock.hash = this.calculateHash(genesisBlock);
    this.chain.push(genesisBlock);
  }

  private calculateHash(block: Omit<Block, "hash">): string {
    return crypto
      .SHA256(
        block.index +
          block.timestamp +
          JSON.stringify(block.transactions) +
          block.previousHash +
          block.nonce,
      )
      .toString();
  }

  private getLatestBlock(): Block {
    if (this.chain.length === 0) {
      throw new Error("Blockchain is empty!");
    }
    return this.chain[this.chain.length - 1]!;
  }

  registerContract(contractType: string, contract: SmartContract): void {
    this.contracts.set(contractType, contract);
  }

  createTransaction(
    from: string,
    to: string,
    stockSymbol: string,
    quantity: number,
    price: number,
    contractType?: string,
    contractData?: Record<string, any>,
  ): Transaction {
    const transaction: Transaction = {
      id: crypto
        .SHA256(
          Date.now().toString() + from + to + stockSymbol + quantity + price,
        )
        .toString(),
      timestamp: Date.now(),
      from,
      to,
      stockSymbol,
      quantity,
      price,
    };

    if (contractType) {
      transaction.contractType = contractType;
      transaction.contractData = contractData;
    }

    // If this is a contract transaction, validate it first
    if (contractType && this.contracts.has(contractType)) {
      const contract = this.contracts.get(contractType)!;
      if (!contract.validateTransaction(transaction)) {
        throw new Error(
          `Invalid transaction for contract type ${contractType}`,
        );
      }
    }

    this.mempool.addTransaction(transaction);
    return transaction;
  }

  mineBlock(minerAddress: string): Block {
    // Execute contracts for all mempool transactions before mining
    this.mempool.getTransactions().forEach((tx) => {
      if (tx.contractType && this.contracts.has(tx.contractType)) {
        const contract = this.contracts.get(tx.contractType)!;
        contract.executeTransaction(tx);
      }
    });

    const pending = this.mempool.getTransactions();
    const block: Omit<Block, "hash"> = {
      index: this.getLatestBlock().index + 1,
      timestamp: Date.now(),
      transactions: pending,
      previousHash: this.getLatestBlock().hash,
      nonce: 0,
    };

    let hash = this.calculateHash(block);
    while (
      hash.substring(0, this.difficulty) !==
      Array(this.difficulty + 1).join("0")
    ) {
      block.nonce++;
      hash = this.calculateHash(block);
    }

    const minedBlock: Block = {
      ...block,
      hash,
    };

    this.chain.push(minedBlock);
    this.mempool.clear();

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
      if (
        currentBlock.hash !==
        this.calculateHash({
          index: currentBlock.index,
          timestamp: currentBlock.timestamp,
          transactions: currentBlock.transactions,
          previousHash: currentBlock.previousHash,
          nonce: currentBlock.nonce,
        })
      ) {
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
    return this.mempool.getTransactions();
  }

  getChain(): Block[] {
    return this.chain;
  }

  getTransactionHistory(stockSymbol?: string): Transaction[] {
    const transactions: Transaction[] = [];

    this.chain.forEach((block) => {
      block.transactions.forEach((tx) => {
        if (!stockSymbol || tx.stockSymbol === stockSymbol) {
          transactions.push(tx);
        }
      });
    });

    return transactions;
  }
}
