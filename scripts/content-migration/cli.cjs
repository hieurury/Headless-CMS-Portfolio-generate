// Offline local migration. Never changes the source, application config or an existing target on first run.
require('dotenv/config');
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes, createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const {
  mongo: { MongoClient },
} = require('mongoose');
const { audit, compareDatabases, migrate } = require('./migrate.cjs');

function guard(test, message) {
  if (!test) throw new Error('Guard: ' + message);
}
const container = 'headless-cms-mongo-1';
function archive(name, file, target, skipOld = false) {
  const tool = target
    ? 'mongorestore --archive --gzip --stopOnError --nsFrom="' +
      name +
      '.*" --nsTo="' +
      target +
      '.*"' +
      (skipOld
        ? ' --nsExclude="' +
          name +
          '.posts" --nsExclude="' +
          name +
          '.posttypes"'
        : '')
    : 'mongodump --db="' + name + '" --archive --gzip';
  const fd = fs.openSync(file, target ? 'r' : 'wx', 0o600);
  try {
    const result = spawnSync(
      'docker',
      [
        'exec',
        '-i',
        container,
        'sh',
        '-ec',
        tool +
          ' --authenticationDatabase=admin --username="$MONGO_INITDB_ROOT_USERNAME" --password="$MONGO_INITDB_ROOT_PASSWORD"',
      ],
      {
        stdio: target ? [fd, 'ignore', 'pipe'] : ['ignore', fd, 'pipe'],
        maxBuffer: 16 * 1024 * 1024,
      },
    );
    guard(result.status === 0, target ? 'restore failed' : 'dump failed');
  } finally {
    fs.closeSync(fd);
  }
}

async function digest(file) {
  const hash = createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

async function run() {
  const [mode, name, runId] = process.argv.slice(2);
  guard(
    ['audit', 'prepare', 'copy', 'verify'].includes(mode),
    'expected audit, prepare, copy or verify',
  );
  const uri = new URL(process.env.MONGODB_URI);
  guard(
    uri.protocol === 'mongodb:' &&
      uri.host === '127.0.0.1:27018' &&
      uri.pathname === '/' + name &&
      /^[A-Za-z0-9_-]+$/.test(name) &&
      !name.startsWith('cms71_'),
    'explicit local source required',
  );
  const client = new MongoClient(uri.href, { serverSelectionTimeoutMS: 8000 });
  try {
    const source = client.db(name);
    const existing = (
      await source.admin().listDatabases({ nameOnly: true })
    ).databases.map((x) => x.name);
    guard(existing.includes(name), 'missing source');
    guard(
      (await source.listCollections().toArray()).some(
        (c) => c.name === 'accounts',
      ),
      'unexpected database',
    );
    const report = await audit(source);
    console.log('Preflight', report.counts);
    if (mode === 'audit') return;
    const prepare = mode === 'prepare';
    const id = prepare ? randomBytes(8).toString('hex') : runId;
    guard(/^[0-9a-f]{16}$/.test(id), 'expected run ID');
    const dir = path.join(
      process.env.LOCALAPPDATA,
      'HeadlessCMS',
      'Backups',
      'M71-' + id,
    );
    const file = path.join(dir, 'source.archive.gz');
    const manifest = path.join(dir, 'run.json');
    const restored = 'cms71_check_' + id;
    const target = 'cms71_next_' + id;
    const expected = { version: 1, id, source: name, target, restored };
    const check = client.db(restored),
      dest = client.db(target);
    if (prepare) {
      guard(
        !existing.includes(target) && !existing.includes(restored),
        'name collision',
      );
      const port = spawnSync('docker', ['port', container, '27017/tcp'], {
        encoding: 'utf8',
      });
      guard(
        port.status === 0 && port.stdout.trim() === '127.0.0.1:27018',
        'wrong container',
      );
      fs.mkdirSync(path.dirname(dir), { recursive: true });
      fs.mkdirSync(dir, { mode: 0o700 });
      console.log('Backup', file);
      archive(name, file);
      archive(name, file, restored);
      await compareDatabases(source, check, 'restore');
      archive(name, file, target, true);
      await compareDatabases(source, dest, 'prepared');
      fs.writeFileSync(
        manifest,
        JSON.stringify(
          { ...expected, sha256: await digest(file), report },
          null,
          2,
        ),
        { flag: 'wx', mode: 0o600 },
      );
      console.log('Verified restore. Use copy with run ID', id);
      return;
    }
    const meta = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    guard(
      Object.keys(expected).every((k) => meta[k] === expected[k]) &&
        existing.includes(restored) &&
        existing.includes(target),
      'run mismatch',
    );
    guard(meta.sha256 === (await digest(file)), 'archive mismatch');
    await compareDatabases(source, check, 'restore');
    if (mode === 'copy') {
      const result = await migrate(check, dest, (batch) =>
        fs.appendFileSync(
          path.join(dir, 'batches.jsonl'),
          JSON.stringify(batch) + '\n',
          { mode: 0o600 },
        ),
      );
      console.log('Changes', result.written);
    }
    await compareDatabases(source, dest, 'migrated');
    console.log(
      'Verified',
      target,
      report.collections,
      'collections',
      report.entries,
      'entries',
    );
  } finally {
    await client.close();
  }
}
run().catch((error) => {
  if (error.failures)
    console.error(
      'Audit failed:',
      error.failures.length,
      error.failures.slice(0, 20),
    );
  else if (/^(Guard|Mismatch|Conflict): /.test(error.message))
    console.error(error.message);
  else console.error('Migration stopped:', error.name, error.code);
  process.exitCode = 1;
});
