const chalk = require("chalk");
const fs = require("fs-extra");
const path = require("path");
const nodeCron = require("node-cron");
const chokidar = require("chokidar");

class NodeService {
  constructor(config) {
    this.config = config;
    this.isRunning = false;
    this.earnings = 0;
    this.storedShards = 0;
    this.uptime = 0;
    this.startTime = null;

    // Stats tracking
    this.stats = {
      totalEarnings: 0,
      totalUptime: 0,
      filesStored: 0,
      dataStored: 0, // in bytes
      challengesPassed: 0,
    };
  }

  async start() {
    if (this.isRunning) {
      console.log(chalk.yellow("⚠️  Node sudah berjalan"));
      return;
    }

    console.log(chalk.blue("🚀 Starting Storage Provider Node...\n"));

    this.startTime = new Date();
    this.isRunning = true;

    // Load previous stats
    await this.loadStats();

    // Show startup info
    this.showStartupInfo();

    // Initialize services
    await this.initializeServices();

    // Start monitoring tasks
    this.startScheduledTasks();

    // Start file watching
    this.startFileWatching();

    // Show real-time status
    this.showRealtimeStatus();

    console.log(chalk.green("\n✅ Storage Node started successfully!"));
    console.log(chalk.cyan("💰 Now earning rewards for providing storage!\n"));

    // Handle graceful shutdown
    this.setupShutdownHandlers();
  }

  async initializeServices() {
    console.log(chalk.blue("🔧 Initializing services..."));

    // Simulate connecting to blockchain network
    await this.simulateNetworkConnection();

    // Simulate node registration
    await this.simulateNodeRegistration();

    // Initialize storage monitoring
    await this.initializeStorageMonitoring();

    console.log(chalk.green("✅ Services initialized"));
  }

  async simulateNetworkConnection() {
    process.stdout.write(chalk.blue("   📡 Connecting to network..."));
    await this.delay(1500);
    console.log(chalk.green(" ✅ Connected"));
  }

  async simulateNodeRegistration() {
    process.stdout.write(chalk.blue("   📝 Registering node..."));
    await this.delay(1000);
    console.log(chalk.green(" ✅ Registered"));
  }

  async initializeStorageMonitoring() {
    process.stdout.write(chalk.blue("   💾 Setting up storage..."));
    await this.delay(800);

    // Check if storage directory exists and is accessible
    try {
      await fs.ensureDir(this.config.storage.path);
      const stats = await fs.stat(this.config.storage.path);
      console.log(chalk.green(" ✅ Ready"));
    } catch (error) {
      console.log(chalk.red(" ❌ Failed"));
      throw new Error(`Storage directory inaccessible: ${error.message}`);
    }
  }

  startScheduledTasks() {
    // Update uptime every minute
    nodeCron.schedule("* * * * *", () => {
      this.updateUptime();
    });

    // Simulate earnings every 2 minutes
    nodeCron.schedule("*/2 * * * *", () => {
      this.simulateEarnings();
    });

    // Simulate storage challenges every 3 minutes
    nodeCron.schedule("*/3 * * * *", () => {
      this.simulateStorageChallenge();
    });

    // Save stats every 5 minutes
    nodeCron.schedule("*/5 * * * *", () => {
      this.saveStats();
    });

    // Status report every 10 minutes
    nodeCron.schedule("*/10 * * * *", () => {
      this.showStatusReport();
    });
  }

  startFileWatching() {
    // Watch for changes in storage directory (simulated)
    const watcher = chokidar.watch(this.config.storage.path, {
      ignored: /(^|[\/\\])\../, // ignore dotfiles
      persistent: true,
    });

    watcher
      .on("add", (filePath) => {
        this.handleNewFile(filePath);
      })
      .on("unlink", (filePath) => {
        this.handleFileRemoval(filePath);
      });
  }

  handleNewFile(filePath) {
    // Simulate storing a new shard
    const fileSize = Math.floor(Math.random() * 10000000) + 1000000; // 1-10MB
    this.storedShards++;
    this.stats.filesStored++;
    this.stats.dataStored += fileSize;

    console.log(
      chalk.gray(
        `   📁 New shard stored: ${path.basename(filePath)} (${this.formatBytes(
          fileSize
        )})`
      )
    );
  }

  handleFileRemoval(filePath) {
    // Simulate shard removal
    this.storedShards = Math.max(0, this.storedShards - 1);
    console.log(chalk.gray(`   🗑️  Shard removed: ${path.basename(filePath)}`));
  }

  simulateEarnings() {
    // Simulate earning rewards based on storage and uptime
    const baseReward = 0.01 + Math.random() * 0.05; // 0.01-0.06 tokens
    const storageBonus = this.storedShards * 0.001; // Bonus per shard
    const uptimeBonus = (this.uptime / 60) * 0.0001; // Bonus per minute uptime

    const reward = baseReward + storageBonus + uptimeBonus;
    this.earnings += reward;
    this.stats.totalEarnings += reward;

    console.log(chalk.yellow(`   💰 Earned: ${reward.toFixed(4)} tokens`));
    console.log(
      chalk.gray(
        `      (Base: ${baseReward.toFixed(
          4
        )} + Storage: ${storageBonus.toFixed(
          4
        )} + Uptime: ${uptimeBonus.toFixed(4)})`
      )
    );
  }

  async simulateStorageChallenge() {
    // Simulate storage proof challenge
    process.stdout.write(chalk.blue("   🔐 Storage challenge..."));

    // 90% success rate
    const success = Math.random() < 0.9;
    await this.delay(1000);

    if (success) {
      this.stats.challengesPassed++;
      console.log(chalk.green(" ✅ Passed"));
    } else {
      console.log(chalk.red(" ❌ Failed"));
    }
  }

  updateUptime() {
    this.uptime++;
    this.stats.totalUptime++;
  }

  showRealtimeStatus() {
    console.log(chalk.cyan("\n📊 Real-time Status:"));
    console.log(chalk.cyan("   (Updates every 2 minutes)"));

    const statusInterval = setInterval(() => {
      if (!this.isRunning) {
        clearInterval(statusInterval);
        return;
      }

      const currentEarnings = this.earnings.toFixed(4);
      const totalEarnings = this.stats.totalEarnings.toFixed(4);
      const uptimeFormatted = this.formatUptime(this.uptime);

      process.stdout.write(
        "\r" +
          chalk.yellow(
            `   📈 Earnings: ${currentEarnings} (Total: ${totalEarnings}) | ` +
              `⏱️  Uptime: ${uptimeFormatted} | ` +
              `📁 Shards: ${this.storedShards} | ` +
              `✅ Challenges: ${this.stats.challengesPassed}`
          )
      );
    }, 120000); // Update every 2 minutes
  }

  showStatusReport() {
    console.log("\n" + chalk.blue("📋 Status Report:"));
    console.log(
      chalk.cyan(`   Node: ${this.config._metadata?.nodeId || "Unknown"}`)
    );
    console.log(
      chalk.cyan(
        `   Wallet: ${this.config.wallet?.address.substring(0, 10)}...`
      )
    );
    console.log(
      chalk.cyan(
        `   Storage: ${this.config.storage.allocated} at ${path.basename(
          this.config.storage.path
        )}`
      )
    );
    console.log(
      chalk.cyan(`   Running since: ${this.startTime.toLocaleString()}`)
    );
    console.log(
      chalk.green(
        `   Total Earnings: ${this.stats.totalEarnings.toFixed(4)} tokens`
      )
    );
  }

  showStartupInfo() {
    console.log(chalk.green("🎯 Node Information:"));
    console.log(
      chalk.cyan(`   Node ID: ${this.config._metadata?.nodeId || "Unknown"}`)
    );
    console.log(chalk.cyan(`   Wallet: ${this.config.wallet?.address}`));
    console.log(chalk.cyan(`   Storage: ${this.config.storage.allocated}`));
    console.log(chalk.cyan(`   Network: ${this.config.network}`));
    console.log(
      chalk.gray(
        `   Config: ${path.dirname(this.config._metadata?.configPath || "")}\n`
      )
    );
  }

  setupShutdownHandlers() {
    // Handle CTRL+C
    process.on("SIGINT", () => {
      this.stop("SIGINT");
    });

    // Handle process termination
    process.on("SIGTERM", () => {
      this.stop("SIGTERM");
    });

    // Handle process exit
    process.on("exit", () => {
      if (this.isRunning) {
        this.stop("EXIT");
      }
    });
  }

  async stop(signal = "manual") {
    if (!this.isRunning) return;

    console.log(chalk.yellow("\n\n🛑 Shutting down Storage Node..."));

    this.isRunning = false;

    // Save final stats
    await this.saveStats();

    // Show shutdown summary
    this.showShutdownSummary();

    console.log(chalk.green(`✅ Storage Node stopped gracefully (${signal})`));

    if (signal !== "EXIT") {
      process.exit(0);
    }
  }

  showShutdownSummary() {
    const totalEarnings = this.stats.totalEarnings.toFixed(4);
    const totalUptime = this.formatUptime(this.stats.totalUptime);
    const efficiency =
      (this.stats.challengesPassed /
        (this.stats.challengesPassed +
          Math.floor(this.stats.totalUptime / 3))) *
      100;

    console.log(chalk.blue("\n📈 Session Summary:"));
    console.log(
      chalk.cyan(`   Total Earnings: ${chalk.green(totalEarnings + " tokens")}`)
    );
    console.log(chalk.cyan(`   Total Uptime: ${chalk.green(totalUptime)}`));
    console.log(
      chalk.cyan(`   Files Stored: ${chalk.green(this.stats.filesStored)}`)
    );
    console.log(
      chalk.cyan(
        `   Data Stored: ${chalk.green(
          this.formatBytes(this.stats.dataStored)
        )}`
      )
    );
    console.log(
      chalk.cyan(
        `   Challenge Success: ${chalk.green(efficiency.toFixed(1) + "%")}`
      )
    );
  }

  async loadStats() {
    try {
      const statsPath = path.join(
        this.config.storage.path,
        "logs",
        "node-stats.json"
      );
      if (await fs.pathExists(statsPath)) {
        const statsData = await fs.readJson(statsPath);
        this.stats = { ...this.stats, ...statsData };
      }
    } catch (error) {
      // If stats file doesn't exist or is corrupt, start fresh
      console.log(chalk.yellow("   📊 Starting with fresh stats"));
    }
  }

  async saveStats() {
    try {
      const statsPath = path.join(
        this.config.storage.path,
        "logs",
        "node-stats.json"
      );
      await fs.ensureDir(path.dirname(statsPath));
      await fs.writeJson(statsPath, this.stats, { spaces: 2 });
    } catch (error) {
      console.log(chalk.red("   ❌ Failed to save stats:", error.message));
    }
  }

  // Utility functions
  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  formatUptime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  }

  formatBytes(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }
}

module.exports = NodeService;
