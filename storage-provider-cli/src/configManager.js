const fs = require("fs");
const path = require("path");
const chalk = require("chalk");

class ConfigManager {
  constructor() {
    this.configDir = path.join(
      process.env.HOME || process.env.USERPROFILE,
      ".storage-provider"
    );
    this.configPath = path.join(this.configDir, "config.json");
  }

  // Cek apakah sudah ada config
  hasConfig() {
    console.log(this.configPath);
    return fs.existsSync(this.configPath);
  }

  // Load config yang sudah ada
  loadConfig() {
    try {
      if (this.hasConfig()) {
        const configData = fs.readFileSync(this.configPath, "utf8");
        return JSON.parse(configData);
      }
      return null;
    } catch (error) {
      console.log(chalk.red("❌ Error loading config:", error.message));
      return null;
    }
  }

  // Save config baru
  saveConfig(config) {
    try {
      // Buat directory jika belum ada
      if (!fs.existsSync(this.configDir)) {
        fs.mkdirSync(this.configDir, { recursive: true });
      }

      // Tambah metadata
      const configWithMeta = {
        ...config,
        _metadata: {
          version: "1.0.0",
          lastUpdated: new Date().toISOString(),
          nodeId: this.generateNodeId(),
        },
      };

      fs.writeFileSync(
        this.configPath,
        JSON.stringify(configWithMeta, null, 2)
      );
      console.log(chalk.green("✅ Configuration saved!"));
      return true;
    } catch (error) {
      console.log(chalk.red("❌ Error saving config:", error.message));
      return false;
    }
  }

  // Generate simple node ID
  generateNodeId() {
    return "node_" + Math.random().toString(36).substr(2, 9).toUpperCase();
  }

  // Get config path (untuk info)
  getConfigPath() {
    return this.configPath;
  }

  // Hapus config (reset)
  resetConfig() {
    try {
      if (this.hasConfig()) {
        fs.unlinkSync(this.configPath);
        console.log(chalk.yellow("🗑️  Configuration reset!"));
        return true;
      }
      return false;
    } catch (error) {
      console.log(chalk.red("❌ Error resetting config:", error.message));
      return false;
    }
  }
}

// Tambah di bagian paling bawah, sebelum module.exports
ConfigManager.prototype.showConfig = function () {
  const config = this.loadConfig();

  if (!config) {
    console.log(chalk.yellow("❌ No configuration found. Run setup first:"));
    console.log(chalk.cyan("   node bin/cli.js setup"));
    return;
  }

  console.log(chalk.blue("📁 Current Configuration:\n"));
  console.log(chalk.cyan("Storage:"));
  console.log(`  Allocated: ${chalk.yellow(config.storage.allocated)}`);
  console.log(`  Path: ${chalk.yellow(config.storage.path)}`);

  console.log(chalk.cyan("\nNetwork:"));
  console.log(`  Type: ${chalk.yellow(config.network)}`);
  console.log(`  Auto-start: ${chalk.yellow(config.autoStart ? "Yes" : "No")}`);

  // ↓ TAMBAH WALLET INFO ↓
  if (config.wallet) {
    console.log(chalk.cyan("\nWallet:"));
    console.log(`  Address: ${chalk.yellow(config.wallet.address)}`);
    console.log(
      `  Created: ${chalk.yellow(
        new Date(config.wallet.createdAt).toLocaleString()
      )}`
    );
  }

  if (config._metadata) {
    console.log(chalk.cyan("\nMetadata:"));
    console.log(`  Node ID: ${chalk.yellow(config._metadata.nodeId)}`);
    console.log(
      `  Last Updated: ${chalk.yellow(
        new Date(config._metadata.lastUpdated).toLocaleString()
      )}`
    );
  }
};

module.exports = ConfigManager;
