import { SmartContract } from "./base";
import type { Transaction } from "../blockchain";

export enum OrderType {
  BUY = "BUY",
  SELL = "SELL",
}

export interface TradeOrder {
  id: string;
  createdAt: number;
  userAddress: string;
  stockSymbol: string;
  orderType: OrderType;
  quantity: number;
  price: number;
  quantityFilled: number;
  active: boolean;
}

interface OrderData {
  stockSymbol: string;
  orderType: OrderType;
  quantity: number;
  price: number;
}

interface CancelOrderData {
  orderId: string;
}

export class TradingContract extends SmartContract {
  private orders: Map<string, TradeOrder> = new Map();

  validateTransaction(transaction: Transaction): boolean {
    if (!transaction.contractData) {
      console.error("Missing contract data");
      return false;
    }

    if ("orderId" in transaction.contractData) {
      // This is a cancel order transaction
      return this.validateCancelOrder(transaction);
    } else {
      // This is a place order transaction
      return this.validatePlaceOrder(transaction);
    }
  }

  private validatePlaceOrder(transaction: Transaction): boolean {
    const data = transaction.contractData as OrderData;

    // Validate required fields
    if (
      !data.stockSymbol ||
      data.orderType === undefined ||
      data.quantity === undefined ||
      data.price === undefined
    ) {
      console.error("Missing required fields for order placement");
      return false;
    }

    // Check that the stock exists
    const stock = this.stockExchange.getStock(data.stockSymbol);
    if (!stock) {
      console.error(`Stock ${data.stockSymbol} does not exist`);
      return false;
    }

    // Validate price and quantity
    if (data.quantity <= 0 || data.price <= 0) {
      console.error("Price and quantity must be positive");
      return false;
    }

    // For sell orders, check that user has enough shares
    if (data.orderType === OrderType.SELL) {
      const userHoldings = this.stockExchange.getUserHoldings(transaction.from);
      const holding = userHoldings.find(
        (h) => h.stockSymbol === data.stockSymbol,
      );

      if (!holding || holding.quantity < data.quantity) {
        console.error("Not enough shares to place sell order");
        return false;
      }
    }

    return true;
  }

  private validateCancelOrder(transaction: Transaction): boolean {
    const data = transaction.contractData as CancelOrderData;

    // Check that order exists
    if (!data.orderId || !this.orders.has(data.orderId)) {
      console.error(`Order ${data.orderId} does not exist`);
      return false;
    }

    // Check that user owns the order
    const order = this.orders.get(data.orderId)!;
    if (order.userAddress !== transaction.from) {
      console.error("Cannot cancel another user's order");
      return false;
    }

    // Check that order is still active
    if (!order.active) {
      console.error("Order is already fulfilled or canceled");
      return false;
    }

    return true;
  }

  executeTransaction(transaction: Transaction): boolean {
    if (!this.validateTransaction(transaction)) {
      return false;
    }

    if ("orderId" in transaction.contractData!) {
      // Handle cancel order
      const data = transaction.contractData as CancelOrderData;
      return this.executeCancelOrder(transaction.from, data);
    } else {
      // Handle place order
      const data = transaction.contractData as OrderData;
      return this.executePlaceOrder(transaction.from, data);
    }
  }

  private executePlaceOrder(userAddress: string, data: OrderData): boolean {
    // Create the order
    const orderId = `order-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const order: TradeOrder = {
      id: orderId,
      createdAt: Date.now(),
      userAddress,
      stockSymbol: data.stockSymbol,
      orderType: data.orderType,
      quantity: data.quantity,
      price: data.price,
      quantityFilled: 0,
      active: true,
    };

    this.orders.set(orderId, order);

    // Try to match with existing orders
    this.matchOrders(order);

    return true;
  }

  private executeCancelOrder(
    userAddress: string,
    data: CancelOrderData,
  ): boolean {
    const order = this.orders.get(data.orderId)!;
    order.active = false;
    this.orders.set(data.orderId, order);

    console.log(`Order ${data.orderId} canceled successfully`);

    return true;
  }

  private matchOrders(newOrder: TradeOrder): void {
    const matchingOrders: TradeOrder[] = [];

    // Find matching orders
    this.orders.forEach((order) => {
      if (
        !order.active ||
        order.stockSymbol !== newOrder.stockSymbol ||
        order.orderType === newOrder.orderType ||
        order.userAddress === newOrder.userAddress
      ) {
        return;
      }

      // For buy orders, match with sell orders with lower or equal price
      if (
        newOrder.orderType === OrderType.BUY &&
        order.price <= newOrder.price
      ) {
        matchingOrders.push(order);
      }
      // For sell orders, match with buy orders with higher or equal price
      else if (
        newOrder.orderType === OrderType.SELL &&
        order.price >= newOrder.price
      ) {
        matchingOrders.push(order);
      }
    });

    // Sort by price (best price first)
    matchingOrders.sort((a, b) => {
      if (newOrder.orderType === OrderType.BUY) {
        return a.price - b.price; // Buy at lowest price first
      } else {
        return b.price - a.price; // Sell at highest price first
      }
    });

    // Execute trades
    for (const matchingOrder of matchingOrders) {
      if (!newOrder.active) break;

      const remainingNewOrderQuantity =
        newOrder.quantity - newOrder.quantityFilled;
      const remainingMatchingQuantity =
        matchingOrder.quantity - matchingOrder.quantityFilled;

      if (remainingNewOrderQuantity <= 0 || remainingMatchingQuantity <= 0) {
        continue;
      }

      // Determine trade quantity and price
      const tradeQuantity = Math.min(
        remainingNewOrderQuantity,
        remainingMatchingQuantity,
      );
      const tradePrice = matchingOrder.price; // Use the existing order's price

      // Update order fill amounts
      newOrder.quantityFilled += tradeQuantity;
      matchingOrder.quantityFilled += tradeQuantity;

      // Mark orders as inactive if completely filled
      if (newOrder.quantityFilled >= newOrder.quantity) {
        newOrder.active = false;
      }

      if (matchingOrder.quantityFilled >= matchingOrder.quantity) {
        matchingOrder.active = false;
      }

      this.orders.set(matchingOrder.id, matchingOrder);
      this.orders.set(newOrder.id, newOrder);

      // Determine buyer and seller
      const buyerAddress =
        newOrder.orderType === OrderType.BUY
          ? newOrder.userAddress
          : matchingOrder.userAddress;
      const sellerAddress =
        newOrder.orderType === OrderType.SELL
          ? newOrder.userAddress
          : matchingOrder.userAddress;

      // Execute the stock transfer
      this.stockExchange.updateUserHoldings(
        sellerAddress,
        newOrder.stockSymbol,
        -tradeQuantity,
      );

      this.stockExchange.updateUserHoldings(
        buyerAddress,
        newOrder.stockSymbol,
        tradeQuantity,
      );

      // Update the stock's current price
      this.stockExchange.updateStockPrice(newOrder.stockSymbol, tradePrice);

      console.log(
        `Executed trade: ${tradeQuantity} shares of ${newOrder.stockSymbol} at $${tradePrice}`,
      );
    }
  }

  getContractType(): string {
    return "TRADING";
  }

  getActiveOrders(stockSymbol?: string): TradeOrder[] {
    const activeOrders: TradeOrder[] = [];

    this.orders.forEach((order) => {
      if (order.active && (!stockSymbol || order.stockSymbol === stockSymbol)) {
        activeOrders.push(order);
      }
    });

    return activeOrders;
  }

  getUserOrders(userAddress: string): TradeOrder[] {
    const userOrders: TradeOrder[] = [];

    this.orders.forEach((order) => {
      if (order.userAddress === userAddress) {
        userOrders.push(order);
      }
    });

    return userOrders;
  }
}
