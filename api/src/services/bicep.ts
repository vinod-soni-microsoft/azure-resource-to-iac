import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import logger from '../lib/logger.js';

const execAsync = promisify(exec);

export class BicepService {
  private tempDir: string;

  constructor() {
    this.tempDir = join(tmpdir(), 'bicep-generator');
  }

  async ensureTempDir(): Promise<void> {
    try {
      await mkdir(this.tempDir, { recursive: true });
    } catch (error) {
      logger.error({ error }, 'Failed to create temp directory');
    }
  }

  async decompile(armTemplate: any): Promise<string> {
    await this.ensureTempDir();

    const tempJsonPath = join(this.tempDir, `template-${Date.now()}.json`);
    const tempBicepPath = tempJsonPath.replace('.json', '.bicep');

    try {
      // Write ARM template to file
      await writeFile(tempJsonPath, JSON.stringify(armTemplate, null, 2));

      // Run bicep decompile
      logger.info({ tempJsonPath }, 'Decompiling ARM template to Bicep');
      
      const { stdout, stderr } = await execAsync(
        `bicep decompile "${tempJsonPath}" --force`,
        { maxBuffer: 10 * 1024 * 1024 } // 10MB buffer
      );

      if (stderr && stderr.includes('Error')) {
        logger.warn({ stderr }, 'Bicep decompile warnings/errors');
      }

      // Read the generated bicep file
      const { readFile } = await import('fs/promises');
      const bicepContent = await readFile(tempBicepPath, 'utf-8');

      return bicepContent;
    } catch (error: any) {
      logger.error({ error, message: error.message }, 'Bicep decompilation failed');
      throw new Error(`Bicep decompilation failed: ${error.message}`);
    } finally {
      // Cleanup
      try {
        await unlink(tempJsonPath);
        await unlink(tempBicepPath);
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  async build(bicepContent: string): Promise<any> {
    await this.ensureTempDir();

    const tempBicepPath = join(this.tempDir, `template-${Date.now()}.bicep`);
    const tempJsonPath = tempBicepPath.replace('.bicep', '.json');

    try {
      // Write Bicep to file
      await writeFile(tempBicepPath, bicepContent);

      // Run bicep build
      logger.info({ tempBicepPath }, 'Building Bicep to ARM');
      
      const { stdout, stderr } = await execAsync(
        `bicep build "${tempBicepPath}"`,
        { maxBuffer: 10 * 1024 * 1024 }
      );

      if (stderr && stderr.includes('Error')) {
        logger.warn({ stderr }, 'Bicep build warnings/errors');
      }

      // Read the generated JSON
      const { readFile } = await import('fs/promises');
      const jsonContent = await readFile(tempJsonPath, 'utf-8');

      return JSON.parse(jsonContent);
    } catch (error: any) {
      logger.error({ error }, 'Bicep build failed');
      throw new Error(`Bicep build failed: ${error.message}`);
    } finally {
      // Cleanup
      try {
        await unlink(tempBicepPath);
        await unlink(tempJsonPath);
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  async format(bicepContent: string): Promise<string> {
    await this.ensureTempDir();

    const tempBicepPath = join(this.tempDir, `template-${Date.now()}.bicep`);

    try {
      // Write Bicep to file
      await writeFile(tempBicepPath, bicepContent);

      // Run bicep format
      await execAsync(`bicep format "${tempBicepPath}"`);

      // Read the formatted file
      const { readFile } = await import('fs/promises');
      const formattedContent = await readFile(tempBicepPath, 'utf-8');

      return formattedContent;
    } catch (error: any) {
      logger.warn({ error }, 'Bicep format failed, returning original');
      return bicepContent;
    } finally {
      // Cleanup
      try {
        await unlink(tempBicepPath);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}
