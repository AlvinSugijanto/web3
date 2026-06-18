const { ethers } = require("ethers");
const CryptoJS = require("crypto-js");
const chalk = require("chalk");
const fs = require("fs-extra");

class WalletManager {
  constructor() {
    this.configManager = require("./configManager");
  }

  // Generate wallet baru
  async generateNewWallet(password) {
    console.log(chalk.blue("🔐 Generating new wallet..."));

    try {
      // Generate random wallet
      const wallet = ethers.Wallet.createRandom();

      // Encrypt private key dengan password
      const encryptedPrivateKey = CryptoJS.AES.encrypt(
        wallet.privateKey,
        password
      ).toString();

      const walletData = {
        address: wallet.address,
        encryptedPrivateKey: encryptedPrivateKey,
        publicKey: wallet.publicKey,
        mnemonic: wallet.mnemonic.phrase, // HATI-HATI: ini sensitive!
        createdAt: new Date().toISOString(),
      };

      console.log(chalk.green("✅ Wallet generated successfully!"));
      console.log(chalk.gray("   Address: " + wallet.address));

      return walletData;
    } catch (error) {
      console.log(chalk.red("❌ Error generating wallet:", error.message));
      throw error;
    }
  }

  // Decrypt wallet untuk signing (jangan simpan decrypted!)
  decryptWallet(encryptedPrivateKey, password) {
    try {
      const bytes = CryptoJS.AES.decrypt(encryptedPrivateKey, password);
      const privateKey = bytes.toString(CryptoJS.enc.Utf8);

      if (!privateKey) {
        throw new Error("Invalid password");
      }

      return new ethers.Wallet(privateKey);
    } catch (error) {
      throw new Error("Failed to decrypt wallet: " + error.message);
    }
  }

  // Get wallet info dari config (tanpa decrypt private key)
  async getWalletInfo() {
    const configManager = new this.configManager();
    const config = configManager.loadConfig();

    if (!config || !config.wallet) {
      return null;
    }

    return {
      address: config.wallet.address,
      publicKey: config.wallet.publicKey,
      createdAt: config.wallet.createdAt,
    };
  }

  // Validate wallet address format
  isValidAddress(address) {
    try {
      return ethers.isAddress(address);
    } catch (error) {
      return false;
    }
  }

  // Show wallet info dengan format yang bagus
  async showWalletInfo() {
    const walletInfo = await this.getWalletInfo();

    if (!walletInfo) {
      console.log(chalk.yellow("❌ No wallet found. Run setup first."));
      return false;
    }

    console.log(chalk.blue("\n👛 Wallet Information:"));
    console.log(
      chalk.cyan("   Address:    ") + chalk.yellow(walletInfo.address)
    );
    console.log(
      chalk.cyan("   Public Key: ") +
        chalk.gray(walletInfo.publicKey.substring(0, 20) + "...")
    );
    console.log(
      chalk.cyan("   Created:    ") +
        chalk.gray(new Date(walletInfo.createdAt).toLocaleString())
    );

    // Show balance (simulated untuk sekarang)
    const simulatedBalance = (Math.random() * 10 + 0.1).toFixed(4);
    console.log(
      chalk.cyan("   Balance:    ") + chalk.green(simulatedBalance + " TEST")
    );

    console.log(chalk.blue("\n📋 Network:"));
    console.log(chalk.cyan("   Chain:      ") + "Polygon Testnet");
    console.log(chalk.cyan("   RPC:        ") + "https://polygon-rpc.com");

    return true;
  }

  // Backup wallet info (HATI-HATI - hanya untuk user)
  async showBackupInfo(password) {
    const configManager = new this.configManager();
    const config = configManager.loadConfig();

    if (!config || !config.wallet) {
      console.log(chalk.red("❌ No wallet found."));
      return false;
    }

    try {
      // Decrypt untuk verifikasi password dan show mnemonic
      const decryptedWallet = this.decryptWallet(
        config.wallet.encryptedPrivateKey,
        password
      );

      console.log(chalk.yellow("\n🚨 CRITICAL BACKUP INFORMATION 🚨"));
      console.log(chalk.red("⚠️  Simpan informasi ini di tempat yang AMAN!"));
      console.log(chalk.red("⚠️  Jangan share dengan SIAPAPUN!\n"));

      console.log(chalk.cyan("📝 Mnemonic Phrase:"));
      console.log(chalk.yellow("   " + config.wallet.mnemonic));

      console.log(chalk.cyan("\n🔑 Private Key:"));
      console.log(chalk.yellow("   " + decryptedWallet.privateKey));

      console.log(chalk.cyan("\n📍 Address:"));
      console.log(chalk.yellow("   " + config.wallet.address));

      console.log(chalk.red("\n💀 JIKA INFORMASI INI HILANG:"));
      console.log("   - Dana akan HILANG SELAMANYA");
      console.log("   - Tidak bisa recover wallet");
      console.log("   - Token rewards akan hilang");

      return true;
    } catch (error) {
      console.log(chalk.red("❌ Invalid password!"));
      return false;
    }
  }
}

module.exports = WalletManager;
