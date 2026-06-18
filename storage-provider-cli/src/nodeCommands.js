const chalk = require("chalk");
const ConfigManager = require("./configManager");
const NodeService = require("./nodeService");

async function startNode() {
  console.log(chalk.blue("🔍 Loading configuration...\n"));

  const configManager = new ConfigManager();
  const config = configManager.loadConfig();

  if (!config) {
    console.log(
      chalk.red("❌ No configuration found. Please run setup first:")
    );
    console.log(chalk.cyan("   node bin/cli.js setup"));
    return;
  }

  if (!config.wallet) {
    console.log(chalk.red("❌ Wallet not configured. Please run setup first:"));
    console.log(chalk.cyan("   node bin/cli.js setup"));
    return;
  }

  try {
    const nodeService = new NodeService(config);
    await nodeService.start();

    // Keep the process running
    console.log(chalk.yellow("\n💡 Press Ctrl+C to stop the node"));
  } catch (error) {
    console.log(chalk.red(`❌ Failed to start node: ${error.message}`));
  }
}

async function nodeStatus() {
  const configManager = new ConfigManager();
  const config = configManager.loadConfig();

  if (!config) {
    console.log(chalk.red("❌ No configuration found."));
    return;
  }

  console.log(chalk.blue("📊 Node Status:\n"));

  // Basic node info
  console.log(chalk.cyan("Node Information:"));
  console.log(`  ID: ${config._metadata?.nodeId || "Unknown"}`);
  console.log(`  Status: ${chalk.yellow("Not Running")}`);
  console.log(`  Wallet: ${config.wallet?.address || "Not configured"}`);
  console.log(`  Storage: ${config.storage.allocated}`);
  console.log(`  Network: ${config.network}`);

  // Try to load stats
  try {
    const fs = require("fs-extra");
    const path = require("path");
    const statsPath = path.join(config.storage.path, "logs", "node-stats.json");

    if (await fs.pathExists(statsPath)) {
      const stats = await fs.readJson(statsPath);
      console.log(chalk.cyan("\nHistorical Stats:"));
      console.log(
        `  Total Earnings: ${chalk.green(
          stats.totalEarnings?.toFixed(4) || "0"
        )} tokens`
      );
      console.log(
        `  Total Uptime: ${chalk.green(formatUptime(stats.totalUptime || 0))}`
      );
      console.log(`  Files Stored: ${chalk.green(stats.filesStored || 0)}`);
      console.log(
        `  Challenges Passed: ${chalk.green(stats.challengesPassed || 0)}`
      );
    }
  } catch (error) {
    // Ignore errors for stats
  }

  console.log(chalk.yellow("\n💡 Start node with: node bin/cli.js node start"));
}

function formatUptime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const days = Math.floor(hours / 24);
  const hrs = hours % 24;

  if (days > 0) {
    return `${days}d ${hrs}h ${mins}m`;
  } else if (hours > 0) {
    return `${hours}h ${mins}m`;
  } else {
    return `${mins}m`;
  }
}

module.exports = { startNode, nodeStatus };
