const os = require("os");
const fs = require("fs");
const { exec } = require("child_process");
const chalk = require("chalk");

function checkStorage() {
  console.log(chalk.blue("🔍 Checking available storage...\n"));

  const ConfigManager = require("./configManager");
  const configManager = new ConfigManager();
  if (configManager.hasConfig()) {
    const config = configManager.loadConfig();
    console.log(chalk.yellow("📁 Current Configuration:"));
    console.log(
      `   Storage: ${chalk.cyan(config.storage.allocated)} at ${chalk.cyan(
        config.storage.path
      )}`
    );
    console.log(`   Network: ${chalk.cyan(config.network)}`);
    console.log("");
  }

  const platform = os.platform();

  if (platform === "win32") {
    checkWindowsStorage();
  } else if (platform === "linux") {
    checkLinuxStorage();
  } else if (platform === "darwin") {
    checkMacStorage();
  } else {
    console.log(chalk.red("❌ OS tidak didukung: " + platform));
  }
}

function checkWindowsStorage() {
  exec(
    "wmic logicaldisk get size,freespace,caption",
    (error, stdout, stderr) => {
      if (error) {
        console.log(chalk.red("❌ Error:", error.message));
        return;
      }

      console.log(chalk.yellow("💾 Storage Information (Windows):"));
      console.log(chalk.cyan("Drive | Free Space | Total Size"));
      console.log("-----------------------------");

      const lines = stdout.split("\n").filter((line) => line.trim());

      // Skip header line
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line) {
          const parts = line.split(/\s+/).filter((part) => part.trim());
          if (parts.length >= 3) {
            const drive = parts[0];
            const freeSpace = formatBytes(parseInt(parts[1]));
            const totalSize = formatBytes(parseInt(parts[2]));

            console.log(`${drive}     | ${freeSpace} | ${totalSize}`);
          }
        }
      }

      showSummary();
    }
  );
}

function checkLinuxStorage() {
  exec("df -h", (error, stdout, stderr) => {
    if (error) {
      console.log(chalk.red("❌ Error:", error.message));
      return;
    }

    console.log(chalk.yellow("💾 Storage Information (Linux):"));
    console.log(stdout);
    showSummary();
  });
}

function checkMacStorage() {
  exec("df -h", (error, stdout, stderr) => {
    if (error) {
      console.log(chalk.red("❌ Error:", error.message));
      return;
    }

    console.log(chalk.yellow("💾 Storage Information (macOS):"));
    console.log(stdout);
    showSummary();
  });
}

function showSummary() {
  console.log("\n" + chalk.green("📊 Summary:"));

  // Cek storage menggunakan fs (fallback method)

  try {
    const drives = getDrivesInfo();
    drives.forEach((drive) => {
      const freeGB = drive.free / (1024 * 1024 * 1024);
      const status = freeGB > 100 ? "✅" : freeGB > 50 ? "⚠️" : "❌";
      console.log(`${status} ${drive.path}: ${formatBytes(drive.free)} free`);
    });

    const totalFree = drives.reduce((sum, drive) => sum + drive.free, 0);
    console.log(chalk.blue(`\n💫 Total free space: ${formatBytes(totalFree)}`));

    if (totalFree > 100 * 1024 * 1024 * 1024) {
      console.log(
        chalk.green("🎉 Excellent! Anda bisa menjadi Storage Provider!")
      );
    } else if (totalFree > 50 * 1024 * 1024 * 1024) {
      console.log(
        chalk.yellow("👍 Good! Anda masih bisa menjadi Storage Provider.")
      );
    } else {
      console.log(
        chalk.red(
          "💡 Consider freeing up more space untuk menjadi Storage Provider."
        )
      );
    }
  } catch (error) {
    console.log(chalk.red("❌ Tidak bisa mendapatkan info storage detail"));
  }
}

function getDrivesInfo() {
  const drives = [];

  // Untuk Windows
  if (os.platform() === "win32") {
    const drivesList = ["C:", "D:", "E:", "F:", "G:"];

    drivesList.forEach((drive) => {
      try {
        const stats = fs.statSync(drive + "\\");
        const free = stats ? getFreeSpaceSync(drive) : 0;
        if (free > 0) {
          drives.push({
            path: drive,
            free: free,
          });
        }
      } catch (error) {
        // Drive tidak ada, skip
      }
    });
  } else {
    // Untuk Linux/Mac, cek root directory
    try {
      const free = getFreeSpaceSync("/");
      drives.push({
        path: "/",
        free: free,
      });
    } catch (error) {
      console.log(chalk.red("Error getting root directory info"));
    }
  }

  return drives;
}

function getFreeSpaceSync(path) {
  try {
    // Method sederhana - untuk demo saja
    // Di production, gunakan package seperti 'diskusage'
    return require("os").freemem() * 1024; // Approximation
  } catch (error) {
    return 0;
  }
}

function formatBytes(bytes) {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

module.exports = { checkStorage };
