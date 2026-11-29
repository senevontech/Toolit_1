import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { UPLOAD_DIR } from '../config/multer.config';
import { TEMP_FILE_PREFIX } from './job-runner';

const SWEEP_INTERVAL_MS = 10 * 60 * 1000;
const MAX_AGE_MS = Number(process.env.TEMP_FILE_MAX_AGE_MS) || 30 * 60 * 1000;

/**
 * Safety net: deletes uploads and converter outputs left behind by crashes,
 * aborted requests or killed processes.
 */
@Injectable()
export class TempSweeperService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TempSweeperService.name);
  private timer?: NodeJS.Timeout;

  onModuleInit() {
    void this.sweep();
    this.timer = setInterval(() => void this.sweep(), SWEEP_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async sweep() {
    const removed =
      (await this.sweepDir(UPLOAD_DIR, () => true)) +
      (await this.sweepDir(os.tmpdir(), (name) => name.startsWith(TEMP_FILE_PREFIX)));
    if (removed > 0) this.logger.log(`Removed ${removed} stale temp file(s)`);
  }

  private async sweepDir(dir: string, match: (name: string) => boolean): Promise<number> {
    let removed = 0;
    let entries: string[];
    try {
      entries = await fs.promises.readdir(dir);
    } catch {
      return 0;
    }
    const cutoff = Date.now() - MAX_AGE_MS;
    for (const name of entries) {
      if (!match(name)) continue;
      const full = path.join(dir, name);
      try {
        const stat = await fs.promises.stat(full);
        if (stat.isFile() && stat.mtimeMs < cutoff) {
          await fs.promises.unlink(full);
          removed += 1;
        }
      } catch {
        // file vanished or is locked; try again next sweep
      }
    }
    return removed;
  }
}
