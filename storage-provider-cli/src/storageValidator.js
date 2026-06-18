const fs = require("fs-extra");
const path = require("path");
const { exec } = require("child_process");
const { promisify } = require("util");
const chalk = require("chalk");

const execAsync = promisify(exec);

class StorageValidator {
  constructor() {
    this.minimumSpace = 100 * 1024 * 1024 * 1024; // 100GB in bytes
  }

  // Validasi directory dan space
  async validateStoragePath(storagePath, allocatedSize) {
    console.log(chalk.blue("\n🔍 Validating storage location..."));

    const results = {
      isValid: false,
      errors: [],
      warnings: [],
      info: {},
    };

    try {
      // 1. Check jika directory exists
      const exists = await fs.pathExists(storagePath);

      if (!exists) {
        console.log(
          chalk.yellow(`📁 Directory tidak ada, membuat: ${storagePath}`)
        );
        await fs.ensureDir(storagePath);
        results.info.created = true;
      } else {
        console.log(chalk.green(`📁 Directory sudah ada: ${storagePath}`));
        results.info.exists = true;
      }

      // 2. Check write permission
      const testFile = path.join(storagePath, ".write-test");
      try {
        await fs.writeFile(testFile, "test");
        await fs.remove(testFile);
        console.log(chalk.green("✅ Write permission: OK"));
        results.info.writable = true;
      } catch (error) {
        results.errors.push(`Tidak bisa write ke directory: ${error.message}`);
        console.log(chalk.red("❌ Write permission: FAILED"));
      }

      // 3. Check available space
      const spaceInfo = await this.getAvailableSpace(storagePath);
      results.info.availableSpace = spaceInfo.free;
      results.info.totalSpace = spaceInfo.total;

      console.log(
        `💾 Available space: ${chalk.cyan(this.formatBytes(spaceInfo.free))}`
      );
      console.log(
        `💾 Total space: ${chalk.cyan(this.formatBytes(spaceInfo.total))}`
      );

      // 4. Check jika space cukup
      const allocatedBytes = this.parseStorageSize(allocatedSize);
      if (spaceInfo.free < allocatedBytes) {
        results.warnings.push(
          `Available space (${this.formatBytes(
            spaceInfo.free
          )}) kurang dari yang dialokasikan (${allocatedSize})`
        );
        console.log(
          chalk.yellow(`⚠️  Warning: Space tidak cukup untuk ${allocatedSize}`)
        );
      } else {
        console.log(chalk.green(`✅ Space cukup untuk ${allocatedSize}`));
      }

      // 5. Final validation
      if (results.errors.length === 0) {
        results.isValid = true;
        console.log(
          chalk.green("\n🎉 Storage location validated successfully!")
        );
      } else {
        console.log(chalk.red("\n❌ Storage validation failed!"));
      }
    } catch (error) {
      results.errors.push(`Error validating storage: ${error.message}`);
      console.log(chalk.red(`❌ Validation error: ${error.message}`));
    }

    return results;
  }

  // Get available space di directory tertentu
  async getAvailableSpace(dirPath) {
    const platform = process.platform;

    try {
      if (platform === "win32") {
        return await this.getWindowsSpace(dirPath);
      } else {
        return await this.getUnixSpace(dirPath);
      }
    } catch (error) {
      // Fallback: use current directory
      return await this.getFallbackSpace();
    }
  }

  async getWindowsSpace(dirPath) {
    try {
      const drive = path.parse(dirPath).root;
      const { stdout } = await execAsync(
        `wmic logicaldisk where "DeviceID='${drive}'" get FreeSpace,Size /value`
      );

      const lines = stdout.split("\n");
      let freeSpace = 0;
      let totalSpace = 0;

      lines.forEach((line) => {
        if (line.startsWith("FreeSpace=")) {
          freeSpace = parseInt(line.split("=")[1]);
        } else if (line.startsWith("Size=")) {
          totalSpace = parseInt(line.split("=")[1]);
        }
      });

      return { free: freeSpace, total: totalSpace };
    } catch (error) {
      return await this.getFallbackSpace();
    }
  }

  async getUnixSpace(dirPath) {
    try {
      const { stdout } = await execAsync(
        `df -k "${dirPath}" | awk 'NR==2 {print $4,$2}'`
      );
      const [freeKB, totalKB] = stdout.split(" ").map(Number);
      return {
        free: freeKB * 1024,
        total: totalKB * 1024,
      };
    } catch (error) {
      return await this.getFallbackSpace();
    }
  }

  async getFallbackSpace() {
    // Fallback method - kurang akurat tapi better than nothing
    const os = require("os");
    return {
      free: os.freemem(),
      total: os.totalmem(),
    };
  }

  // Parse storage size string ke bytes
  parseStorageSize(sizeString) {
    const units = {
      KB: 1024,
      MB: 1024 * 1024,
      GB: 1024 * 1024 * 1024,
      TB: 1024 * 1024 * 1024 * 1024,
    };

    const match = sizeString.match(/^(\d+)([KMGTP]?B)$/i);
    if (!match) {
      throw new Error(`Invalid storage size format: ${sizeString}`);
    }

    const value = parseInt(match[1]);
    const unit = match[2].toUpperCase();

    return value * (units[unit] || 1);
  }

  // Format bytes ke human readable
  formatBytes(bytes) {
    if (bytes === 0) return "0 Bytes";

    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }

  // Create storage directory structure
  async createStorageStructure(storagePath) {
    console.log(chalk.blue("\n📁 Creating storage structure..."));

    const directories = ["shards", "temp", "logs", "backups"];

    try {
      for (const dir of directories) {
        const fullPath = path.join(storagePath, dir);
        await fs.ensureDir(fullPath);
        console.log(chalk.green(`   ✅ Created: ${dir}/`));
      }

      // Create README file
      const readmePath = path.join(storagePath, "README.md");
      const readmeContent = `# Storage Provider Data

This directory contains encrypted file shards for the decentralized storage network.

## Structure:
- /shards    - Encrypted file fragments
- /temp      - Temporary files
- /logs      - Node operation logs  
- /backups   - Backup files

## Do NOT:
- ❌ Delete files manually
- ❌ Modify file contents
- ❌ Move files to different locations

## Safe to:
- ✅ Monitor disk usage
- ✅ Backup the entire directory
- ✅ Check file counts

This space is actively used to help decentralize storage and earn rewards!
`;

      await fs.writeFile(readmePath, readmeContent);
      console.log(chalk.green("   ✅ Created: README.md"));

      console.log(chalk.green("\n🎉 Storage structure created successfully!"));
    } catch (error) {
      console.log(
        chalk.red(`❌ Error creating storage structure: ${error.message}`)
      );
      throw error;
    }
  }
}

module.exports = StorageValidator;
