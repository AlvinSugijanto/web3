const os = require("os");
const chalk = require("chalk");

function showSystemInfo() {
  console.log(chalk.blue("🖥️  System Information\n"));

  console.log(chalk.yellow("📋 Basic Info:"));
  console.log(`  OS: ${chalk.cyan(os.type())} ${chalk.cyan(os.release())}`);
  console.log(`  Platform: ${chalk.cyan(os.platform())}`);
  console.log(`  Architecture: ${chalk.cyan(os.arch())}`);
  console.log(`  Username: ${chalk.cyan(os.userInfo().username)}`);

  console.log(chalk.yellow("\n💾 Memory:"));
  console.log(`  Total RAM: ${chalk.cyan(formatBytes(os.totalmem()))}`);
  console.log(`  Free RAM: ${chalk.cyan(formatBytes(os.freemem()))}`);
  console.log(
    `  Used RAM: ${chalk.cyan(formatBytes(os.totalmem() - os.freemem()))}`
  );

  console.log(chalk.yellow("\n⚡ CPU:"));
  console.log(`  Model: ${chalk.cyan(os.cpus()[0].model)}`);
  console.log(`  Cores: ${chalk.cyan(os.cpus().length)}`);
  console.log(`  Speed: ${chalk.cyan(os.cpus()[0].speed + " MHz")}`);

  console.log(chalk.yellow("\n🏠 System Uptime:"));
  console.log(`  Uptime: ${chalk.cyan(formatUptime(os.uptime()))}`);

  console.log(chalk.yellow("\n📁 Home Directory:"));
  console.log(`  Path: ${chalk.cyan(os.homedir())}`);
}

function formatBytes(bytes) {
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  if (bytes === 0) return "0 Bytes";
  const i = parseInt(Math.floor(Math.log(bytes) / Math.log(1024)));
  return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + " " + sizes[i];
}

function formatUptime(seconds) {
  const days = Math.floor(seconds / (24 * 60 * 60));
  const hours = Math.floor((seconds % (24 * 60 * 60)) / (60 * 60));
  const mins = Math.floor((seconds % (60 * 60)) / 60);

  return `${days}d ${hours}h ${mins}m`;
}

module.exports = showSystemInfo;
