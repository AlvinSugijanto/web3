const inquirer = require("inquirer");
const chalk = require("chalk");
const fs = require("fs-extra");
const path = require("path");
const ConfigManager = require("./configManager");
const { checkStorage } = require("./storageCheck");
const StorageValidator = require("./storageValidator");
const WalletManager = require("./walletManager"); // ← Tambah ini

async function setupNode() {
  console.log(chalk.blue("🛠️  Storage Provider Setup\n"));

  const configManager = new ConfigManager();
  const storageValidator = new StorageValidator();
  const walletManager = new WalletManager();

  // Step 1: Cek jika sudah ada config
  if (configManager.hasConfig()) {
    const { overwrite } = await inquirer.prompt([
      {
        type: "confirm",
        name: "overwrite",
        message: "Configuration sudah ada. Apakah ingin setup ulang?",
        default: false,
      },
    ]);

    if (!overwrite) {
      console.log(chalk.yellow("Setup dibatalkan."));
      return;
    }
  }

  // Step 2: Show system check dulu
  console.log(chalk.yellow("📊 Checking system requirements...\n"));
  await showQuickStorageCheck();

  // Step 3: Tanya configuration
  const config = await askConfigurationQuestions();

  // Step 4: Wallet setup ← TAMBAH INI
  console.log(chalk.blue("\n👛 Wallet Setup"));
  const walletConfig = await setupWallet(walletManager);
  config.wallet = walletConfig;

  // Step 5: Validasi storage location
  const validation = await storageValidator.validateStoragePath(
    config.storage.path,
    config.storage.allocated
  );

  if (!validation.isValid) {
    console.log(chalk.red("\n❌ Setup failed! Masalah:"));
    validation.errors.forEach((error) =>
      console.log(chalk.red(`   - ${error}`))
    );
    validation.warnings.forEach((warning) =>
      console.log(chalk.yellow(`   - ${warning}`))
    );

    const { continueAnyway } = await inquirer.prompt([
      {
        type: "confirm",
        name: "continueAnyway",
        message: "Lanjutkan setup anyway? (tidak disarankan)",
        default: false,
      },
    ]);

    if (!continueAnyway) {
      console.log(chalk.yellow("Setup dibatalkan."));
      return;
    }
  }

  // Step 6: Buat storage structure
  try {
    await storageValidator.createStorageStructure(config.storage.path);
  } catch (error) {
    console.log(
      chalk.red(`❌ Failed to create storage structure: ${error.message}`)
    );

    const { continueSetup } = await inquirer.prompt([
      {
        type: "confirm",
        name: "continueSetup",
        message: "Lanjutkan setup tanpa storage structure?",
        default: false,
      },
    ]);

    if (!continueSetup) {
      console.log(chalk.yellow("Setup dibatalkan."));
      return;
    }
  }

  // Step 7: Simpan config
  const success = configManager.saveConfig(config);

  if (success) {
    showSetupSummary(config, configManager.getConfigPath());

    // Step 8: Tanya untuk backup ← TAMBAH INI
    await askForBackup(walletManager);
  }
}

// TAMBAH FUNGSI BARU: Setup wallet
async function setupWallet(walletManager) {
  const answers = await inquirer.prompt([
    {
      type: "list",
      name: "walletOption",
      message: "Pilih wallet option:",
      choices: [
        { name: "🆕 Create New Wallet (Recommended)", value: "create" },
        { name: "📥 Import Existing Wallet", value: "import" },
      ],
    },
    {
      type: "password",
      name: "password",
      message: "Buat password untuk encrypt wallet:",
      validate: (input) => {
        if (input.length < 8) {
          return "Password minimal 8 karakter";
        }
        return true;
      },
    },
    {
      type: "password",
      name: "confirmPassword",
      message: "Konfirmasi password:",
      validate: (input, answers) => {
        if (input !== answers.password) {
          return "Password tidak cocok";
        }
        return true;
      },
    },
  ]);

  if (answers.walletOption === "create") {
    // Generate new wallet
    return await walletManager.generateNewWallet(answers.password);
  } else {
    // Import existing wallet (basic implementation)
    console.log(chalk.yellow("⚠️  Import wallet feature coming soon..."));
    console.log(chalk.yellow("   Generating new wallet instead..."));
    return await walletManager.generateNewWallet(answers.password);
  }
}

// TAMBAH FUNGSI BARU: Ask for backup
async function askForBackup(walletManager) {
  const { backupNow } = await inquirer.prompt([
    {
      type: "confirm",
      name: "backupNow",
      message: "Tampilkan backup information sekarang? (SANGAT PENTING)",
      default: true,
    },
  ]);

  if (backupNow) {
    console.log(chalk.yellow("\n🔐 Verifikasi password untuk backup..."));

    const { password } = await inquirer.prompt([
      {
        type: "password",
        name: "password",
        message: "Masukkan password wallet:",
      },
    ]);

    const success = await walletManager.showBackupInfo(password);

    if (success) {
      console.log(chalk.green("\n✅ Backup information displayed."));
      console.log(chalk.red("🚨 SIMPAN INFORMASI INI DI TEMPAT AMAN!"));
    }
  } else {
    console.log(chalk.yellow("💡 Ingat untuk backup wallet nanti dengan:"));
    console.log(chalk.cyan("   node bin/cli.js wallet backup"));
  }
}

// ... (fungsi showQuickStorageCheck dan askConfigurationQuestions tetap sama)

async function showQuickStorageCheck() {
  // Simple storage check tanpa detail
  const os = require("os");
  const freeGB = os.freemem() / (1024 * 1024 * 1024);
  const totalGB = os.totalmem() / (1024 * 1024 * 1024);

  console.log(
    `💾 RAM: ${freeGB.toFixed(1)}GB free dari ${totalGB.toFixed(1)}GB total`
  );

  if (freeGB > 4) {
    console.log(chalk.green("✅ RAM: OK"));
  } else {
    console.log(chalk.yellow("⚠️  RAM: Minimal 4GB recommended"));
  }

  // Check storage space sederhana
  try {
    const stats = fs.statSync(process.cwd());
    console.log(chalk.gray(`📁 Current directory: ${process.cwd()}`));
  } catch (error) {
    // Ignore error
  }

  console.log(""); // Empty line
}

async function askConfigurationQuestions() {
  const questions = [
    {
      type: "list",
      name: "storageSize",
      message: "Berapa storage yang ingin Anda sumbangkan?",
      choices: [
        { name: "100GB (Minimum)", value: "100GB" },
        { name: "250GB (Recommended)", value: "250GB" },
        { name: "500GB (Good)", value: "500GB" },
        { name: "1TB (Excellent)", value: "1TB" },
        { name: "Custom", value: "custom" },
      ],
    },
    {
      type: "input",
      name: "customStorageSize",
      message: "Masukkan custom storage size (contoh: 200GB, 750GB):",
      when: (answers) => answers.storageSize === "custom",
      validate: (input) => {
        if (/^\d+[GM]B$/i.test(input)) {
          return true;
        }
        return "Format: angka diikuti GB atau MB (contoh: 200GB, 500MB)";
      },
    },
    {
      type: "input",
      name: "storagePath",
      message: "Directory untuk menyimpan data:",
      default: () => path.join(process.cwd(), "storage-data"),
      validate: (input) => {
        if (!input.trim()) {
          return "Directory tidak boleh kosong";
        }
        return true;
      },
    },
    {
      type: "confirm",
      name: "autoStart",
      message: "Auto-start node ketika komputer menyala?",
      default: true,
    },
    {
      type: "list",
      name: "network",
      message: "Pilih network:",
      choices: [
        { name: "Testnet (Recommended untuk testing)", value: "testnet" },
        { name: "Mainnet (Real tokens)", value: "mainnet" },
      ],
      default: "testnet",
    },
  ];

  const answers = await inquirer.prompt(questions);

  // Process answers
  const finalStorageSize =
    answers.storageSize === "custom"
      ? answers.customStorageSize
      : answers.storageSize;

  return {
    storage: {
      allocated: finalStorageSize,
      path: answers.storagePath,
    },
    network: answers.network,
    autoStart: answers.autoStart,
    setupCompleted: true,
    firstSetup: new Date().toISOString(),
  };
}

function showSetupSummary(config, configPath) {
  console.log(chalk.green("\n🎉 Setup Completed!"));
  console.log(chalk.cyan("\n📋 Configuration Summary:"));
  console.log(
    `   Storage Allocated: ${chalk.yellow(config.storage.allocated)}`
  );
  console.log(`   Storage Path: ${chalk.yellow(config.storage.path)}`);
  console.log(`   Network: ${chalk.yellow(config.network)}`);
  console.log(
    `   Auto-start: ${chalk.yellow(config.autoStart ? "Yes" : "No")}`
  );
  console.log(`   Wallet: ${chalk.yellow(config.wallet.address)}`);
  console.log(`   Config File: ${chalk.gray(configPath)}`);

  console.log(chalk.cyan("\n📁 Storage Structure Created:"));
  console.log(`   ${config.storage.path}/`);
  console.log(`   ├── shards/    (Encrypted file fragments)`);
  console.log(`   ├── temp/      (Temporary files)`);
  console.log(`   ├── logs/      (Operation logs)`);
  console.log(`   ├── backups/   (Backup files)`);
  console.log(`   └── README.md  (Documentation)`);

  console.log(chalk.blue("\n🚀 Next Steps:"));
  console.log("   1. Jalankan node:");
  console.log(chalk.cyan("      npm start"));
  console.log("   2. Cek wallet info:");
  console.log(chalk.cyan("      node bin/cli.js wallet info"));
  console.log("   3. Backup wallet:");
  console.log(chalk.cyan("      node bin/cli.js wallet backup"));

  console.log(chalk.green("\n💫 Anda siap menjadi Storage Provider!"));
}

// ... (fungsi showConfig tetap sama)
function showConfig() {
  const configManager = new ConfigManager();
  const config = configManager.loadConfig();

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

  if (config._metadata) {
    console.log(chalk.cyan("\nMetadata:"));
    console.log(`  Node ID: ${chalk.yellow(config._metadata.nodeId)}`);
    console.log(
      `  Last Updated: ${chalk.yellow(
        new Date(config._metadata.lastUpdated).toLocaleString()
      )}`
    );
  }
}
module.exports = { setupNode, showConfig };
