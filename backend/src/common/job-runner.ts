import { spawn } from 'child_process';
import { randomUUID } from 'crypto';
import * as os from 'os';
import * as path from 'path';

/**
 * Runs external converters (python / ffmpeg / ghostscript) with:
 *  - a global concurrency cap, so a burst of uploads cannot exhaust CPU/RAM
 *  - a hard timeout that kills hung processes
 *  - optional stdin input (used for passwords so they never appear in `ps`)
 */

const MAX_CONCURRENT_JOBS = Math.max(1, Number(process.env.MAX_CONCURRENT_JOBS) || 2);
const MAX_QUEUED_JOBS = Math.max(0, Number(process.env.MAX_QUEUED_JOBS) || 20);
const MAX_STDERR_BYTES = 64 * 1024;

let running = 0;
const waiters: Array<() => void> = [];

export class JobQueueFullError extends Error {
  constructor() {
    super('Server is busy, please try again in a minute.');
  }
}

export class JobTimeoutError extends Error {
  constructor(command: string, timeoutMs: number) {
    super(`${command} timed out after ${Math.round(timeoutMs / 1000)}s`);
  }
}

export class JobFailedError extends Error {
  constructor(
    command: string,
    public readonly exitCode: number | null,
    public readonly stderr: string,
  ) {
    super(`${command} exited with code ${exitCode}`);
  }
}

export class JobSpawnError extends Error {}

async function acquireSlot(): Promise<void> {
  if (running < MAX_CONCURRENT_JOBS) {
    running += 1;
    return;
  }
  if (waiters.length >= MAX_QUEUED_JOBS) {
    throw new JobQueueFullError();
  }
  await new Promise<void>((resolve) => waiters.push(resolve));
  running += 1;
}

function releaseSlot(): void {
  running -= 1;
  const next = waiters.shift();
  if (next) next();
}

export type RunOptions = {
  timeoutMs: number;
  stdin?: string;
};

export async function runJob(command: string, args: string[], options: RunOptions): Promise<void> {
  await acquireSlot();
  try {
    await new Promise<void>((resolve, reject) => {
      const child = spawn(command, args, { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
      let stderr = '';
      let settled = false;

      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (error) reject(error);
        else resolve();
      };

      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        finish(new JobTimeoutError(command, options.timeoutMs));
      }, options.timeoutMs);

      child.stderr?.on('data', (chunk: Buffer) => {
        if (stderr.length < MAX_STDERR_BYTES) stderr += chunk.toString();
      });

      child.on('error', (error) => finish(new JobSpawnError(`${command} could not be started: ${error.message}`)));

      child.on('close', (code) => {
        if (code === 0) finish();
        else finish(new JobFailedError(command, code, stderr));
      });

      child.stdin?.on('error', () => undefined);
      if (options.stdin !== undefined) child.stdin?.write(options.stdin);
      child.stdin?.end();
    });
  } finally {
    releaseSlot();
  }
}

export function tempOutputPath(extension: string): string {
  return path.join(os.tmpdir(), `toolmitra_${Date.now()}_${randomUUID()}.${extension}`);
}

export const TEMP_FILE_PREFIX = 'toolmitra_';
