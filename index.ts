import { Blockchain } from './blockchain';
import { StockExchange } from './stock';
import { CLI } from './cli';
import { BlockchainStorage } from './storage';
import { ContractDeployer } from './contracts/deployer';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const USER_FILE = path.join(DATA_DIR, 'user.json');

// Function to save user address
function saveUserAddress(address: string): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(USER_FILE, JSON.stringify({ address }));
}

// Function to load user address
function loadUserAddress(): string | null {
  try {
    if (fs.existsSync(USER_FILE)) {
      const data = JSON.parse(fs.readFileSync(USER_FILE, 'utf-8'));
      return data.address;
    }
  } catch (error) {
    console.error('Failed to load user address:', error);
  }
  return null;
}

async function main() {
  // Create or load the blockchain
  const blockchain = new Blockchain();
  const stockExchange = new StockExchange();
  const storage = new BlockchainStorage(blockchain, stockExchange);
  
  // Deploy smart contracts
  const deployer = new ContractDeployer(blockchain, stockExchange);
  deployer.deployAllContracts();
  
  // Load blockchain data if available
  const loadedBlockchain = storage.loadBlockchain();
  if (loadedBlockchain) {
    Object.assign(blockchain, loadedBlockchain);
  }
  
  // Load user address
  const userAddress = loadUserAddress() || `user-${Math.floor(Math.random() * 10000).toString(16)}`;
  
  // Load user holdings if available
  const loadedHoldings = storage.loadUserHoldings();
  if (loadedHoldings) {
    stockExchange.loadUserHoldings(loadedHoldings);
  }
  // Load persisted stocks if available
  const loadedStocks = storage.loadStocks();
  if (loadedStocks) {
    stockExchange.loadStocks(loadedStocks);
  }

  // Initialize and start the CLI with user address
  const cli = new CLI(blockchain, stockExchange, userAddress);
  
  // Save user address for persistence
  saveUserAddress(cli.getUserAddress());
  
  await cli.start();
}

main().catch(console.error);