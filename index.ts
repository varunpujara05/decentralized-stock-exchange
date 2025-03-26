import { Blockchain } from './blockchain';
import { StockExchange } from './stock';
import { CLI } from './cli';
import { BlockchainStorage } from './storage';

async function main() {
  // Create or load the blockchain
  const storage = new BlockchainStorage(new Blockchain());
  const loadedBlockchain = storage.loadBlockchain();
  
  const blockchain = loadedBlockchain || new Blockchain();
  const stockExchange = new StockExchange();
  
  // Initialize and start the CLI
  const cli = new CLI(blockchain, stockExchange);
  await cli.start();
}

main().catch(console.error);