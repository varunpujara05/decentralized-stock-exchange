import chalk from "chalk";
import figlet from "figlet";
import inquirer from "inquirer";
import { Blockchain, type Transaction, type Block } from "./blockchain";
import { StockExchange, type Stock } from "./stock";
import { BlockchainStorage } from "./storage";
import { ContractDeployer } from "./contracts/deployer";

export class CLI {
  private blockchain: Blockchain;
  private stockExchange: StockExchange;
  private storage: BlockchainStorage;
  private userAddress: string;
  private predefinedUsers: string[] = [
    "user-1",
    "user-2",
    "user-3",
    "user-4",
    "user-5",
    "user-6",
    "user-7",
    "user-8",
  ];
  private autoMineInterval: any;

  constructor(
    blockchain: Blockchain,
    stockExchange: StockExchange,
    userAddress?: string,
  ) {
    this.blockchain = blockchain;
    this.stockExchange = stockExchange;
    this.storage = new BlockchainStorage(blockchain, stockExchange);
    this.userAddress =
      userAddress || `user-${Math.floor(Math.random() * 10000).toString(16)}`;
  }

  getUserAddress(): string {
    return this.userAddress;
  }

  async start() {
    console.clear();
    this.displayHeader();
    this.startAutoMine();
    await this.showMainMenu();
    clearInterval(this.autoMineInterval!);
  }

  private displayHeader() {
    console.log(
      chalk.blue(
        figlet.textSync("DecentralStock", { horizontalLayout: "full" }),
      ),
    );
    console.log(
      chalk.yellow("🌐 Decentralized Stock Exchange - Your address: ") +
        chalk.green(this.userAddress),
    );
    console.log(
      chalk.gray("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"),
    );
  }

  private async showMainMenu() {
    while (true) {
      const { choice } = await inquirer.prompt([
        {
          type: "list",
          name: "choice",
          message: chalk.cyan("What would you like to do?"),
          choices: [
            { name: "📊 View Available Stocks", value: "viewStocks" },
            { name: "👝 View My Portfolio", value: "viewPortfolio" },
            { name: "💰 Buy Stocks", value: "buyStocks" },
            { name: "💸 Sell Stocks", value: "sellStocks" },
            { name: "📜 View Transaction History", value: "viewHistory" },
            { name: "⛏️ Mine Pending Transactions", value: "mine" },
            { name: "🔍 View Blockchain", value: "viewBlockchain" },
            { name: "✅ Verify Blockchain", value: "verify" },
            { name: "💾 Save Blockchain", value: "save" },
            { name: "📄 Deploy Contract", value: "deployContract" },
            { name: "📋 Deploy All Contracts", value: "deployAllContracts" },
            { name: "➕ List New Stock", value: "listStock" },
            { name: "🔄 Peer-to-Peer Trade", value: "peerTrade" },
            { name: "🔀 Switch User", value: "switchUser" },
            { name: "❌ Exit", value: "exit" },
          ],
        },
      ]);

      switch (choice) {
        case "viewStocks":
          this.viewStocks();
          break;
        case "viewPortfolio":
          this.viewPortfolio();
          break;
        case "buyStocks":
          await this.buyStocks();
          break;
        case "sellStocks":
          await this.sellStocks();
          break;
        case "viewHistory":
          await this.viewTransactionHistory();
          break;
        case "mine":
          this.mineTransactions();
          break;
        case "viewBlockchain":
          this.viewBlockchain();
          break;
        case "verify":
          this.verifyBlockchain();
          break;
        case "save":
          this.saveBlockchain();
          break;
        case "deployContract":
          await this.deployContract();
          break;
        case "deployAllContracts":
          this.deployAllContracts();
          break;
        case "listStock":
          await this.listNewStock();
          break;
        case "peerTrade":
          await this.peerTrade();
          break;
        case "switchUser":
          await this.switchUser();
          break;
        case "exit":
          console.log(
            chalk.green(
              "Thank you for using the Decentralized Stock Exchange!",
            ),
          );
          return;
      }
    }
  }

  private viewStocks() {
    const stocks = this.stockExchange.getAllStocks();

    console.log(chalk.magenta("\n📊 Available Stocks:"));
    console.log(
      chalk.gray(
        "┌─────────┬────────────────────────┬────────────┬───────────────┐",
      ),
    );
    console.log(
      chalk.gray(
        "│ Symbol  │ Name                   │ Price ($)  │ Available     │",
      ),
    );
    console.log(
      chalk.gray(
        "├─────────┼────────────────────────┼────────────┼───────────────┤",
      ),
    );

    stocks.forEach((stock) => {
      console.log(
        chalk.gray("│ ") +
          chalk.green(stock.symbol.padEnd(7)) +
          chalk.gray(" │ ") +
          chalk.cyan(stock.name.padEnd(19)) +
          chalk.gray(" │ ") +
          chalk.yellow(stock.currentPrice.toString().padEnd(10)) +
          chalk.gray(" │ ") +
          chalk.blue(stock.availableShares.toString().padEnd(13)) +
          chalk.gray(" │"),
      );
    });

    console.log(
      chalk.gray(
        "└─────────┴────────────────────────┴────────────┴───────────────┘",
      ),
    );
    console.log();
  }

  private viewPortfolio(): void {
    const holdings = this.stockExchange.getUserHoldings(this.userAddress);

    if (holdings.length === 0) {
      console.log(chalk.yellow("\nYou don't own any stocks yet.\n"));
      return;
    }

    console.log(chalk.magenta("\n👝 Your Portfolio:"));
    console.log(
      chalk.gray("┌─────────┬────────────┬────────────┬──────────────┐"),
    );
    console.log(
      chalk.gray("│ Symbol  │ Name       │ Quantity   │ Value ($)    │"),
    );
    console.log(
      chalk.gray("├─────────┼────────────┼────────────┼──────────────┤"),
    );

    let totalPortfolioValue = 0;

    holdings.forEach((holding) => {
      const stock = this.stockExchange.getStock(holding.stockSymbol)!;
      const value = stock.currentPrice * holding.quantity;
      totalPortfolioValue += value;

      console.log(
        chalk.gray("│ ") +
          chalk.green(stock.symbol.padEnd(7)) +
          chalk.gray(" │ ") +
          chalk.cyan(stock.name.substring(0, 10).padEnd(10)) +
          chalk.gray(" │ ") +
          chalk.yellow(holding.quantity.toString().padEnd(10)) +
          chalk.gray(" │ ") +
          chalk.blue(value.toFixed(2).padEnd(12)) +
          chalk.gray(" │"),
      );
    });

    console.log(
      chalk.gray("├─────────┴────────────┴────────────┼──────────────┤"),
    );
    console.log(
      chalk.gray("│ ") +
        chalk.magenta("Total Portfolio Value".padEnd(28)) +
        chalk.gray(" │ ") +
        chalk.green(totalPortfolioValue.toFixed(2).padEnd(12)) +
        chalk.gray(" │"),
    );
    console.log(
      chalk.gray("└──────────────────────────────────┴──────────────┘"),
    );
    console.log();
  }

  private async buyStocks() {
    const stocks = this.stockExchange.getAllStocks();

    const { stockSymbol } = await inquirer.prompt([
      {
        type: "list",
        name: "stockSymbol",
        message: chalk.cyan("Which stock would you like to buy?"),
        choices: stocks.map((stock) => ({
          name: `${stock.symbol} - ${stock.name} ($${stock.currentPrice})`,
          value: stock.symbol,
        })),
      },
    ]);

    const stock = this.stockExchange.getStock(stockSymbol)!;

    const { quantity } = await inquirer.prompt([
      {
        type: "number",
        name: "quantity",
        message: chalk.cyan(
          `How many shares of ${stock.symbol} would you like to buy?`,
        ),
        validate: (input) => {
          if (input <= 0) return "Please enter a positive number";
          if (input > stock.availableShares)
            return `Only ${stock.availableShares} shares are available`;
          return true;
        },
      },
    ]);

    const totalCost = stock.currentPrice * quantity;

    const { confirm } = await inquirer.prompt([
      {
        type: "confirm",
        name: "confirm",
        message: chalk.yellow(
          `Confirm purchase of ${quantity} ${stock.symbol} shares for $${totalCost.toFixed(2)}?`,
        ),
      },
    ]);

    if (confirm) {
      const transaction = this.blockchain.createTransaction(
        "exchange",
        this.userAddress,
        stock.symbol,
        quantity,
        stock.currentPrice,
      );

      this.stockExchange.executeTransaction(transaction);
      // Save user holdings after transaction
      this.storage.saveUserHoldings();

      console.log(chalk.green(`\n✅ Transaction created successfully!`));
      console.log(chalk.gray(`Transaction ID: ${transaction.id}`));
      console.log(
        chalk.yellow(
          `Note: The transaction is pending until it's mined into a block.\n`,
        ),
      );

      this.displayPendingTransactions();
    } else {
      console.log(chalk.red("\n❌ Transaction cancelled.\n"));
    }
  }

  private async sellStocks() {
    const holdings = this.stockExchange.getUserHoldings(this.userAddress);

    if (holdings.length === 0) {
      console.log(chalk.yellow("\nYou don't own any stocks to sell.\n"));
      return;
    }

    const { stockSymbol } = await inquirer.prompt([
      {
        type: "list",
        name: "stockSymbol",
        message: chalk.cyan("Which stock would you like to sell?"),
        choices: holdings.map((holding) => {
          const stock = this.stockExchange.getStock(holding.stockSymbol)!;
          return {
            name: `${stock.symbol} - ${stock.name} (${holding.quantity} shares @ $${stock.currentPrice})`,
            value: stock.symbol,
          };
        }),
      },
    ]);

    const stock = this.stockExchange.getStock(stockSymbol)!;
    const holding = holdings.find((h) => h.stockSymbol === stockSymbol)!;

    const { quantity } = await inquirer.prompt([
      {
        type: "number",
        name: "quantity",
        message: chalk.cyan(
          `How many shares of ${stock.symbol} would you like to sell?`,
        ),
        validate: (input) => {
          if (input <= 0) return "Please enter a positive number";
          if (input > holding.quantity)
            return `You only own ${holding.quantity} shares`;
          return true;
        },
      },
    ]);

    const totalValue = stock.currentPrice * quantity;

    const { confirm } = await inquirer.prompt([
      {
        type: "confirm",
        name: "confirm",
        message: chalk.yellow(
          `Confirm sale of ${quantity} ${stock.symbol} shares for $${totalValue.toFixed(2)}?`,
        ),
      },
    ]);

    if (confirm) {
      const transaction = this.blockchain.createTransaction(
        this.userAddress,
        "exchange",
        stock.symbol,
        quantity,
        stock.currentPrice,
      );

      this.stockExchange.executeTransaction(transaction);
      // Save user holdings after transaction
      this.storage.saveUserHoldings();

      console.log(chalk.green(`\n✅ Transaction created successfully!`));
      console.log(chalk.gray(`Transaction ID: ${transaction.id}`));
      console.log(
        chalk.yellow(
          `Note: The transaction is pending until it's mined into a block.\n`,
        ),
      );

      this.displayPendingTransactions();
    } else {
      console.log(chalk.red("\n❌ Transaction cancelled.\n"));
    }
  }

  private async viewTransactionHistory() {
    const { filter } = await inquirer.prompt([
      {
        type: "list",
        name: "filter",
        message: chalk.cyan("View transactions:"),
        choices: [
          { name: "All Transactions", value: "all" },
          { name: "My Transactions", value: "my" },
          { name: "By Stock Symbol", value: "stock" },
        ],
      },
    ]);

    let transactions: Transaction[] = [];
    let stockSymbol: string | undefined;

    if (filter === "all") {
      transactions = this.blockchain.getTransactionHistory();
    } else if (filter === "my") {
      transactions = this.blockchain
        .getTransactionHistory()
        .filter(
          (tx) => tx.from === this.userAddress || tx.to === this.userAddress,
        );
    } else if (filter === "stock") {
      const stocks = this.stockExchange.getAllStocks();
      const { symbol } = await inquirer.prompt([
        {
          type: "list",
          name: "symbol",
          message: chalk.cyan("Select a stock:"),
          choices: stocks.map((s) => ({
            name: `${s.symbol} - ${s.name}`,
            value: s.symbol,
          })),
        },
      ]);
      stockSymbol = symbol;
      transactions = this.blockchain.getTransactionHistory(symbol);
    }

    if (transactions.length === 0) {
      console.log(chalk.yellow("\nNo transactions found.\n"));
      return;
    }

    console.log(
      chalk.magenta(
        `\n📜 Transaction History${stockSymbol ? ` for ${stockSymbol}` : ""}:`,
      ),
    );

    console.log(
      chalk.gray(
        "┌──────────┬────────────┬────────────┬───────────┬──────────┐",
      ),
    );
    console.log(
      chalk.gray(
        "│ From     │ To         │ Stock      │ Quantity  │ Price($) │",
      ),
    );
    console.log(
      chalk.gray(
        "├──────────┼────────────┼────────────┼───────────┼──────────┤",
      ),
    );

    transactions.forEach((tx) => {
      const fromAddr =
        tx.from === this.userAddress ? "You" : tx.from.substring(0, 8);
      const toAddr = tx.to === this.userAddress ? "You" : tx.to.substring(0, 8);

      console.log(
        chalk.gray("│ ") +
          chalk.cyan(fromAddr.padEnd(8)) +
          chalk.gray(" │ ") +
          chalk.green(toAddr.padEnd(10)) +
          chalk.gray(" │ ") +
          chalk.yellow(tx.stockSymbol.padEnd(10)) +
          chalk.gray(" │ ") +
          chalk.blue(tx.quantity.toString().padEnd(9)) +
          chalk.gray(" │ ") +
          chalk.magenta(tx.price.toString().padEnd(8)) +
          chalk.gray(" │"),
      );
    });

    console.log(
      chalk.gray(
        "└──────────┴────────────┴────────────┴───────────┴──────────┘",
      ),
    );
    console.log();
  }

  private mineTransactions() {
    const pendingTransactions = this.blockchain.getPendingTransactions();

    if (pendingTransactions.length === 0) {
      console.log(
        chalk.yellow("\nThere are no pending transactions to mine.\n"),
      );
      return;
    }

    console.log(
      chalk.yellow(
        `\n⛏️  Mining ${pendingTransactions.length} pending transactions...`,
      ),
    );

    const startTime = Date.now();
    const minedBlock = this.blockchain.mineBlock(this.userAddress);
    const timeTaken = Date.now() - startTime;

    // Automatically save blockchain after mining
    this.storage.saveBlockchain();

    console.log(
      chalk.green(
        `\n✅ Block successfully mined in ${timeTaken / 1000} seconds!`,
      ),
    );
    console.log(
      chalk.magenta(`Block #${minedBlock.index} added to the blockchain.`),
    );
    console.log(chalk.gray(`Hash: ${minedBlock.hash}`));
    console.log(chalk.green(`✅ Blockchain automatically saved to disk.`));

    // Display the newly mined block
    this.displayBlock(minedBlock, true);
  }

  private verifyBlockchain() {
    const isValid = this.blockchain.isChainValid();

    if (isValid) {
      console.log(
        chalk.green(
          "\n✅ Blockchain is valid! All blocks are correctly linked.\n",
        ),
      );
    } else {
      console.log(
        chalk.red(
          "\n❌ Blockchain validation failed! Chain integrity is compromised.\n",
        ),
      );
    }
  }

  private saveBlockchain() {
    try {
      this.storage.saveAll();
      console.log(
        chalk.green(
          "\n💾 Blockchain data and user holdings saved successfully!\n",
        ),
      );
    } catch (error) {
      console.log(chalk.red("\n❌ Failed to save data.\n"));
      console.error(error);
    }
  }

  private displayPendingTransactions() {
    const pendingTransactions = this.blockchain.getPendingTransactions();

    console.log(chalk.magenta("\n🔄 Pending Transactions:"));

    if (pendingTransactions.length === 0) {
      console.log(chalk.yellow("No pending transactions."));
      return;
    }

    console.log(
      chalk.gray(
        "┌────────────────┬──────────┬────────────┬────────────┬───────────┬──────────┐",
      ),
    );
    console.log(
      chalk.gray(
        "│ Transaction ID │ From     │ To         │ Stock      │ Quantity  │ Price($) │",
      ),
    );
    console.log(
      chalk.gray(
        "├────────────────┼──────────┼────────────┼────────────┼───────────┼──────────┤",
      ),
    );

    pendingTransactions.forEach((tx) => {
      const fromAddr =
        tx.from === this.userAddress ? "You" : tx.from.substring(0, 8);
      const toAddr = tx.to === this.userAddress ? "You" : tx.to.substring(0, 8);

      console.log(
        chalk.gray("│ ") +
          chalk.gray(tx.id.substring(0, 12).padEnd(14)) +
          chalk.gray(" │ ") +
          chalk.cyan(fromAddr.padEnd(8)) +
          chalk.gray(" │ ") +
          chalk.green(toAddr.padEnd(10)) +
          chalk.gray(" │ ") +
          chalk.yellow(tx.stockSymbol.padEnd(10)) +
          chalk.gray(" │ ") +
          chalk.blue(tx.quantity.toString().padEnd(9)) +
          chalk.gray(" │ ") +
          chalk.magenta(tx.price.toString().padEnd(8)) +
          chalk.gray(" │"),
      );
    });

    console.log(
      chalk.gray(
        "└────────────────┴──────────┴────────────┴────────────┴───────────┴──────────┘",
      ),
    );
    console.log();
  }

  private viewBlockchain() {
    const chain = this.blockchain.getChain();

    console.log(chalk.magenta("\n🔗 Blockchain:"));
    console.log(chalk.gray("Total Blocks: ") + chalk.yellow(chain.length));

    for (let i = 0; i < chain.length; i++) {
      const block = chain[i];
      if (block) {
        this.displayBlock(block, i === chain.length - 1);
      }
    }
  }

  private displayBlock(block: Block, isLatest: boolean = false) {
    console.log(
      chalk.gray(
        "\n┌─────────────────────────────────────────────────────────────────────────┐",
      ),
    );
    console.log(
      chalk.gray("│ ") +
        (isLatest
          ? chalk.green("🆕 LATEST BLOCK  ")
          : chalk.cyan(`🧊 BLOCK #${block.index}`)) +
        chalk.gray(" ".repeat(59 - `BLOCK #${block.index}`.length) + "│"),
    );
    console.log(
      chalk.gray(
        "├─────────────────────────────────────────────────────────────────────────┤",
      ),
    );
    console.log(
      chalk.gray("│ ") +
        chalk.yellow("Index:") +
        " ".repeat(10) +
        block.index +
        chalk.gray(" ".repeat(40) + "│"),
    );
    console.log(
      chalk.gray("│ ") +
        chalk.yellow("Timestamp:") +
        " ".repeat(6) +
        new Date(block.timestamp).toLocaleString() +
        chalk.gray(" ".repeat(20) + "│"),
    );
    console.log(
      chalk.gray("│ ") +
        chalk.yellow("Hash:") +
        " ".repeat(11) +
        block.hash.substring(0, 32) +
        "..." +
        chalk.gray(" ".repeat(7) + "│"),
    );
    console.log(
      chalk.gray("│ ") +
        chalk.yellow("Prev Hash:") +
        " ".repeat(6) +
        block.previousHash.substring(0, 32) +
        "..." +
        chalk.gray(" ".repeat(7) + "│"),
    );
    console.log(
      chalk.gray("│ ") +
        chalk.yellow("Nonce:") +
        " ".repeat(10) +
        block.nonce +
        chalk.gray(" ".repeat(40) + "│"),
    );
    console.log(
      chalk.gray("│ ") +
        chalk.yellow("Transactions:") +
        " ".repeat(4) +
        block.transactions.length +
        chalk.gray(" ".repeat(40) + "│"),
    );

    if (block.transactions.length > 0) {
      console.log(
        chalk.gray(
          "├─────────────────────────────────────────────────────────────────────────┤",
        ),
      );
      console.log(
        chalk.gray("│ ") +
          chalk.magenta("TRANSACTIONS:") +
          " ".repeat(47) +
          chalk.gray("│"),
      );

      block.transactions.forEach((tx, idx) => {
        const fromAddr =
          tx.from === this.userAddress ? "You" : tx.from.substring(0, 8);
        const toAddr =
          tx.to === this.userAddress ? "You" : tx.to.substring(0, 8);

        console.log(
          chalk.gray(
            "├─────────────────────────────────────────────────────────────────────────┤",
          ),
        );
        console.log(
          chalk.gray("│ ") +
            chalk.blue(`Transaction #${idx + 1}:`) +
            " ".repeat(43) +
            chalk.gray("│"),
        );
        console.log(
          chalk.gray("│ ") +
            chalk.yellow("From:") +
            " ".repeat(11) +
            fromAddr +
            chalk.gray(" ".repeat(41 - fromAddr.length) + "│"),
        );
        console.log(
          chalk.gray("│ ") +
            chalk.yellow("To:") +
            " ".repeat(13) +
            toAddr +
            chalk.gray(" ".repeat(41 - toAddr.length) + "│"),
        );
        console.log(
          chalk.gray("│ ") +
            chalk.yellow("Stock:") +
            " ".repeat(10) +
            tx.stockSymbol +
            chalk.gray(" ".repeat(41 - tx.stockSymbol.length) + "│"),
        );
        console.log(
          chalk.gray("│ ") +
            chalk.yellow("Quantity:") +
            " ".repeat(7) +
            tx.quantity +
            chalk.gray(" ".repeat(41 - tx.quantity.toString().length) + "│"),
        );
        console.log(
          chalk.gray("│ ") +
            chalk.yellow("Price:") +
            " ".repeat(10) +
            "$" +
            tx.price +
            chalk.gray(" ".repeat(40 - tx.price.toString().length) + "│"),
        );
      });
    }

    console.log(
      chalk.gray(
        "└─────────────────────────────────────────────────────────────────────────┘",
      ),
    );
  }

  private async deployContract() {
    const deployer = new ContractDeployer(this.blockchain, this.stockExchange);

    const { contractType } = await inquirer.prompt([
      {
        type: "list",
        name: "contractType",
        message: chalk.cyan("Which contract would you like to deploy?"),
        choices: [
          { name: "Market Initialization Contract", value: "MARKET_INIT" },
          { name: "Stock Creation Contract", value: "STOCK_CREATION" },
          { name: "IPO Management Contract", value: "IPO_MANAGEMENT" },
          { name: "Trading Contract", value: "TRADING" },
        ],
      },
    ]);

    if (deployer.deployContract(contractType)) {
      console.log(
        chalk.green(`\n✅ Contract ${contractType} deployed successfully!\n`),
      );
    } else {
      console.log(
        chalk.red(`\n❌ Failed to deploy contract ${contractType}\n`),
      );
    }
  }

  private deployAllContracts() {
    const deployer = new ContractDeployer(this.blockchain, this.stockExchange);
    deployer.deployAllContracts();
    console.log(chalk.green("\n✅ All contracts deployed successfully!\n"));
  }

  private async listNewStock() {
    const { symbol, name, price, shares } = await inquirer.prompt([
      {
        type: "input",
        name: "symbol",
        message: chalk.cyan("Enter the stock symbol (e.g., AAPL):"),
        validate: (input) => input.trim() !== "" || "Symbol cannot be empty",
      },
      {
        type: "input",
        name: "name",
        message: chalk.cyan("Enter the stock name (e.g., Apple Inc.):"),
        validate: (input) => input.trim() !== "" || "Name cannot be empty",
      },
      {
        type: "number",
        name: "price",
        message: chalk.cyan("Enter the initial stock price:"),
        validate: (input) => input > 0 || "Price must be greater than 0",
      },
      {
        type: "number",
        name: "shares",
        message: chalk.cyan("Enter the number of available shares:"),
        validate: (input) => input > 0 || "Shares must be greater than 0",
      },
    ]);

    try {
      this.stockExchange.addStock({
        symbol,
        name,
        currentPrice: price,
        totalShares: shares,
        availableShares: shares,
      });
      console.log(
        chalk.green(`\n✅ Stock ${symbol} - ${name} listed successfully!\n`),
      );
    } catch (error) {
      if (error instanceof Error) {
        console.log(chalk.red(`\n❌ Failed to list stock: ${error.message}\n`));
      } else {
        console.log(chalk.red(`\n❌ Failed to list stock: ${String(error)}\n`));
      }
    }
  }

  private async switchUser() {
    const { selectedUser } = await inquirer.prompt([
      {
        type: "list",
        name: "selectedUser",
        message: chalk.cyan("Select user:"),
        choices: this.predefinedUsers,
      },
    ]);
    this.userAddress = selectedUser;
    console.log(chalk.green(`\n✅ Switched to user: ${selectedUser}\n`));
    this.displayHeader();
  }

  private async peerTrade() {
    const otherUsers = this.predefinedUsers.filter(
      (u) => u !== this.userAddress,
    );
    const tradeRoles = ["Buy from user", "Sell to user"];
    const { tradeType } = await inquirer.prompt([
      {
        type: "list",
        name: "tradeType",
        message: chalk.cyan("Trade type:"),
        choices: tradeRoles.map((role) => ({ name: role, value: role })),
      },
    ]);
    if (tradeType === "Buy from user") {
      const sellerChoices = otherUsers.filter(
        (u) => this.stockExchange.getUserHoldings(u).length > 0,
      );
      if (sellerChoices.length === 0) {
        console.log(
          chalk.yellow("\nNo other users have holdings to trade with.\n"),
        );
        return;
      }
      const { seller } = await inquirer.prompt([
        {
          type: "list",
          name: "seller",
          message: chalk.cyan("Select seller:"),
          choices: sellerChoices,
        },
      ]);
      const sellerHoldings = this.stockExchange.getUserHoldings(seller);
      const { stockSymbol } = await inquirer.prompt([
        {
          type: "list",
          name: "stockSymbol",
          message: chalk.cyan("Select stock from seller:"),
          choices: sellerHoldings.map((h) => ({
            name: `${h.stockSymbol} (${h.quantity})`,
            value: h.stockSymbol,
          })),
        },
      ]);
      const holding = sellerHoldings.find(
        (h) => h.stockSymbol === stockSymbol,
      )!;
      const { quantity } = await inquirer.prompt([
        {
          type: "number",
          name: "quantity",
          message: chalk.cyan(`How many shares to buy from ${seller}?`),
          validate: (input) =>
            input <= 0
              ? "Enter positive number"
              : input > holding.quantity
                ? `Seller has only ${holding.quantity}`
                : true,
        },
      ]);
      const { price } = await inquirer.prompt([
        {
          type: "number",
          name: "price",
          message: chalk.cyan("Enter price per share:"),
          validate: (input) => input > 0 || "Price must be greater than 0",
        },
      ]);
      const tx = this.blockchain.createTransaction(
        seller,
        this.userAddress,
        stockSymbol,
        quantity,
        price,
      );
      this.stockExchange.executeTransaction(tx);
      this.storage.saveUserHoldings();
      console.log(
        chalk.green(
          `\n✅ Bought ${quantity} ${stockSymbol} from ${seller} at $${price} per share.`,
        ),
      );
      this.displayPendingTransactions();
    } else {
      const { buyer } = await inquirer.prompt([
        {
          type: "list",
          name: "buyer",
          message: chalk.cyan("Select buyer:"),
          choices: otherUsers,
        },
      ]);
      const myHoldings = this.stockExchange.getUserHoldings(this.userAddress);
      if (myHoldings.length === 0) {
        console.log(chalk.yellow("\nYou have no holdings to sell.\n"));
        return;
      }
      const { stockSymbol } = await inquirer.prompt([
        {
          type: "list",
          name: "stockSymbol",
          message: chalk.cyan("Select stock to sell:"),
          choices: myHoldings.map((h) => ({
            name: `${h.stockSymbol} (${h.quantity})`,
            value: h.stockSymbol,
          })),
        },
      ]);
      const holding = myHoldings.find((h) => h.stockSymbol === stockSymbol)!;
      const { quantity } = await inquirer.prompt([
        {
          type: "number",
          name: "quantity",
          message: chalk.cyan(`How many shares to sell to ${buyer}?`),
          validate: (input) =>
            input <= 0
              ? "Enter positive number"
              : input > holding.quantity
                ? `You have only ${holding.quantity}`
                : true,
        },
      ]);
      const { price } = await inquirer.prompt([
        {
          type: "number",
          name: "price",
          message: chalk.cyan("Enter price per share:"),
          validate: (input) => input > 0 || "Price must be greater than 0",
        },
      ]);
      const tx = this.blockchain.createTransaction(
        this.userAddress,
        buyer,
        stockSymbol,
        quantity,
        price,
      );
      this.stockExchange.executeTransaction(tx);
      this.storage.saveUserHoldings();
      console.log(
        chalk.green(
          `\n✅ Sold ${quantity} ${stockSymbol} to ${buyer} at $${price} per share.`,
        ),
      );
      this.displayPendingTransactions();
    }
  }

  private startAutoMine() {
    this.autoMineInterval = setInterval(() => {
      const pending = this.blockchain.getPendingTransactions();
      if (pending.length > 0) {
        console.log(chalk.yellow("\n⏱️  Auto-mining pending transactions..."));
        const minedBlock = this.blockchain.mineBlock(this.userAddress);
        this.storage.saveAll();
        console.log(chalk.green(`\n✅ Auto-mined block #${minedBlock.index}`));
        this.displayPendingTransactions();
      }
    }, 4000);
  }
}
