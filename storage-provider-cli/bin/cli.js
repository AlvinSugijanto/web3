#!/usr/bin/env node

const { program } = require("commander");
const { checkStorage } = require("../src/storageCheck");
const showSystemInfo = require("../src/systemInfo");
const { setupNode, showConfig } = require("../src/setupCommand");
const { startNode, nodeStatus } = require("../src/nodeCommands"); // ← Tambah ini

program
  .name("storage-check")
  .description("CLI sederhana untuk cek storage komputer")
  .version("1.0.0");

program
  .command("check")
  .description("Cek available storage di komputer")
  .action(() => {
    checkStorage();
  });

program
  .command("info")
  .description("Tampilkan info sistem lengkap")
  .action(() => {
    showSystemInfo();
  });

program
  .command("setup")
  .description("Setup storage provider node")
  .action(() => {
    setupNode();
  });

program
  .command("config")
  .description("Show current configuration")
  .action(() => {
    showConfig();
  });

program
  .command("reset")
  .description("Reset configuration")
  .action(() => {
    const ConfigManager = require("../src/configManager");
    const configManager = new ConfigManager();
    configManager.resetConfig();
  });

// Wallet commands
program
  .command("wallet")
  .description("Wallet management commands")
  .addCommand(
    new program.Command("info")
      .description("Show wallet information")
      .action(async () => {
        const WalletManager = require("../src/walletManager");
        const walletManager = new WalletManager();
        await walletManager.showWalletInfo();
      })
  )
  .addCommand(
    new program.Command("backup")
      .description("Show wallet backup information (CRITICAL)")
      .action(async () => {
        const inquirer = require("inquirer");
        const chalk = require("chalk");
        const WalletManager = require("../src/walletManager");
        const walletManager = new WalletManager();

        console.log(chalk.yellow("🚨 Wallet Backup Information\n"));

        const { password } = await inquirer.prompt([
          {
            type: "password",
            name: "password",
            message: "Masukkan password wallet:",
          },
        ]);

        await walletManager.showBackupInfo(password);
      })
  );

// ↓ TAMBAH NODE COMMANDS ↓
program
  .command("node")
  .description("Node management commands")
  .addCommand(
    new program.Command("start")
      .description("Start storage provider node")
      .action(async () => {
        await startNode();
      })
  )
  .addCommand(
    new program.Command("status")
      .description("Show node status")
      .action(async () => {
        await nodeStatus();
      })
  )
  .addCommand(
    new program.Command("stop")
      .description("Stop storage provider node")
      .action(() => {
        console.log(chalk.yellow("ℹ️  Use Ctrl+C to stop the running node"));
      })
  );

// Default command - jalankan 'check' jika tidak ada command
program.action(() => {
  console.log("🚀 Running storage check...\n");
  checkStorage();
});

program.parse();
