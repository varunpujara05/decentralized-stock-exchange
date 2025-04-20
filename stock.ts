import type { Transaction } from "./blockchain";

export interface Stock {
  symbol: string;
  name: string;
  currentPrice: number;
  totalShares: number;
  availableShares: number;
}

export interface UserHolding {
  stockSymbol: string;
  quantity: number;
}

export class StockExchange {
  private stocks: Map<string, Stock> = new Map();
  private userHoldings: Map<string, UserHolding[]> = new Map();

  constructor() {
    // Add some sample stocks
    this.addStock({
      symbol: "AAPL",
      name: "Apple Inc.",
      currentPrice: 150.0,
      totalShares: 1000,
      availableShares: 1000,
    });

    this.addStock({
      symbol: "MSFT",
      name: "Microsoft Corporation",
      currentPrice: 250.0,
      totalShares: 1000,
      availableShares: 1000,
    });

    this.addStock({
      symbol: "GOOGL",
      name: "Alphabet Inc.",
      currentPrice: 2000.0,
      totalShares: 1000,
      availableShares: 1000,
    });
  }

  addStock(stock: Stock): void {
    this.stocks.set(stock.symbol, stock);
  }

  getStock(symbol: string): Stock | undefined {
    return this.stocks.get(symbol);
  }

  getAllStocks(): Stock[] {
    return Array.from(this.stocks.values());
  }

  updateStockPrice(symbol: string, newPrice: number): boolean {
    const stock = this.stocks.get(symbol);
    if (!stock) return false;

    stock.currentPrice = newPrice;
    this.stocks.set(symbol, stock);
    return true;
  }

  getUserHoldings(userAddress: string): UserHolding[] {
    if (!this.userHoldings.has(userAddress)) {
      this.userHoldings.set(userAddress, []);
    }
    return this.userHoldings.get(userAddress) || [];
  }

  updateUserHoldings(
    userAddress: string,
    stockSymbol: string,
    quantity: number,
  ): boolean {
    if (!this.stocks.has(stockSymbol)) {
      return false;
    }

    const holdings = this.getUserHoldings(userAddress);
    const existingHolding = holdings.find((h) => h.stockSymbol === stockSymbol);

    if (existingHolding) {
      existingHolding.quantity += quantity;
      // Remove holding if quantity becomes 0
      if (existingHolding.quantity <= 0) {
        const index = holdings.indexOf(existingHolding);
        holdings.splice(index, 1);
      }
    } else if (quantity > 0) {
      holdings.push({ stockSymbol, quantity });
    } else {
      return false; // Can't sell what you don't have
    }

    this.userHoldings.set(userAddress, holdings);
    return true;
  }

  executeTransaction(transaction: Transaction): boolean {
    const stock = this.stocks.get(transaction.stockSymbol);
    if (!stock) return false;

    // Buying stocks from exchange
    if (transaction.from === "exchange") {
      if (transaction.quantity > stock.availableShares) return false;

      stock.availableShares -= transaction.quantity;
      this.stocks.set(transaction.stockSymbol, stock);
      this.updateUserHoldings(
        transaction.to,
        transaction.stockSymbol,
        transaction.quantity,
      );
      return true;
    }
    // Selling stocks to exchange
    else if (transaction.to === "exchange") {
      const holdings = this.getUserHoldings(transaction.from);
      const holding = holdings.find(
        (h) => h.stockSymbol === transaction.stockSymbol,
      );

      if (!holding || holding.quantity < transaction.quantity) return false;

      stock.availableShares += transaction.quantity;
      this.stocks.set(transaction.stockSymbol, stock);
      this.updateUserHoldings(
        transaction.from,
        transaction.stockSymbol,
        -transaction.quantity,
      );
      return true;
    }
    // Peer-to-peer trade between users
    else {
      const holdings = this.getUserHoldings(transaction.from);
      const holding = holdings.find(
        (h) => h.stockSymbol === transaction.stockSymbol,
      );
      if (!holding || holding.quantity < transaction.quantity) return false;
      this.updateUserHoldings(
        transaction.from,
        transaction.stockSymbol,
        -transaction.quantity,
      );
      this.updateUserHoldings(
        transaction.to,
        transaction.stockSymbol,
        transaction.quantity,
      );
      return true;
    }

    return false;
  }

  calculateMarketValue(symbol: string, quantity: number): number {
    const stock = this.stocks.get(symbol);
    if (!stock) return 0;

    return stock.currentPrice * quantity;
  }

  // New methods for serialization/deserialization
  getAllUserHoldings(): Record<string, UserHolding[]> {
    const holdingsObject: Record<string, UserHolding[]> = {};

    this.userHoldings.forEach((holdings, address) => {
      holdingsObject[address] = holdings;
    });

    return holdingsObject;
  }

  loadUserHoldings(holdings: Map<string, UserHolding[]>): void {
    this.userHoldings = new Map(holdings);
  }

  // New method to load persisted stocks
  loadStocks(stocks: Stock[]): void {
    this.stocks.clear();
    stocks.forEach((stock) => this.stocks.set(stock.symbol, stock));
  }
}
