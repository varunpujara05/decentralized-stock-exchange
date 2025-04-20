import { Blockchain } from "../blockchain";
import { StockExchange } from "../stock";
import { MarketInitializationContract } from "./market-init";
import { StockCreationContract } from "./stock-creation";
import { IPOManagementContract } from "./ipo-management";
import { TradingContract } from "./trading";

export class ContractDeployer {
  private blockchain: Blockchain;
  private stockExchange: StockExchange;

  constructor(blockchain: Blockchain, stockExchange: StockExchange) {
    this.blockchain = blockchain;
    this.stockExchange = stockExchange;
  }

  deployAllContracts(): void {
    // Deploy Market Initialization Contract
    const marketInit = new MarketInitializationContract(
      this.blockchain,
      this.stockExchange,
    );
    this.blockchain.registerContract(marketInit.getContractType(), marketInit);

    // Deploy Stock Creation Contract
    const stockCreation = new StockCreationContract(
      this.blockchain,
      this.stockExchange,
    );
    this.blockchain.registerContract(
      stockCreation.getContractType(),
      stockCreation,
    );

    // Deploy IPO Management Contract
    const ipoManagement = new IPOManagementContract(
      this.blockchain,
      this.stockExchange,
    );
    this.blockchain.registerContract(
      ipoManagement.getContractType(),
      ipoManagement,
    );

    // Deploy Trading Contract
    const trading = new TradingContract(this.blockchain, this.stockExchange);
    this.blockchain.registerContract(trading.getContractType(), trading);

    console.log("All contracts deployed successfully");
  }

  deployContract(contractType: string): boolean {
    try {
      switch (contractType) {
        case "MARKET_INIT":
          const marketInit = new MarketInitializationContract(
            this.blockchain,
            this.stockExchange,
          );
          this.blockchain.registerContract(
            marketInit.getContractType(),
            marketInit,
          );
          break;

        case "STOCK_CREATION":
          const stockCreation = new StockCreationContract(
            this.blockchain,
            this.stockExchange,
          );
          this.blockchain.registerContract(
            stockCreation.getContractType(),
            stockCreation,
          );
          break;

        case "IPO_MANAGEMENT":
          const ipoManagement = new IPOManagementContract(
            this.blockchain,
            this.stockExchange,
          );
          this.blockchain.registerContract(
            ipoManagement.getContractType(),
            ipoManagement,
          );
          break;

        case "TRADING":
          const trading = new TradingContract(
            this.blockchain,
            this.stockExchange,
          );
          this.blockchain.registerContract(trading.getContractType(), trading);
          break;

        default:
          console.error(`Unknown contract type: ${contractType}`);
          return false;
      }

      console.log(`Contract ${contractType} deployed successfully`);
      return true;
    } catch (error) {
      console.error(`Failed to deploy contract ${contractType}:`, error);
      return false;
    }
  }
}
