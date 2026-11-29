import * as assert from 'node:assert/strict';
import { test } from 'node:test';
import { JobFailedError, JobSpawnError, JobTimeoutError, runJob, tempOutputPath } from '../src/common/job-runner';

const NODE = process.execPath;

test('resolves when the process exits 0', async () => {
  await runJob(NODE, ['-e', 'process.exit(0)'], { timeoutMs: 10_000 });
});

test('rejects with stderr when the process fails', async () => {
  await assert.rejects(
    runJob(NODE, ['-e', 'console.error("boom"); process.exit(3)'], { timeoutMs: 10_000 }),
    (error: unknown) => error instanceof JobFailedError && error.exitCode === 3 && error.stderr.includes('boom'),
  );
});

test('kills hung processes after the timeout', async () => {
  const started = Date.now();
  await assert.rejects(runJob(NODE, ['-e', 'setInterval(() => {}, 1000)'], { timeoutMs: 300 }), JobTimeoutError);
  assert.ok(Date.now() - started < 5_000, 'should not wait for the process');
});

test('reports a missing binary as a spawn error', async () => {
  await assert.rejects(runJob('definitely-not-a-real-binary-xyz', [], { timeoutMs: 5_000 }), JobSpawnError);
});

test('passes stdin to the process (used for passwords)', async () => {
  await runJob(
    NODE,
    ['-e', 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>process.exit(d==="s3cret"?0:1))'],
    { timeoutMs: 10_000, stdin: 's3cret' },
  );
});

test('limits concurrency: extra jobs wait instead of running in parallel', async () => {
  // MAX_CONCURRENT_JOBS defaults to 2; four 300 ms jobs should take ~600 ms, not ~300 ms.
  const started = Date.now();
  await Promise.all(Array.from({ length: 4 }, () => runJob(NODE, ['-e', 'setTimeout(()=>{},300)'], { timeoutMs: 10_000 })));
  assert.ok(Date.now() - started >= 550, `took ${Date.now() - started} ms`);
});

test('temp output paths are unique', () => {
  const paths = new Set(Array.from({ length: 1000 }, () => tempOutputPath('pdf')));
  assert.equal(paths.size, 1000);
});
