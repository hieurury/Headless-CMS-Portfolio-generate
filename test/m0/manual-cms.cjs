// Run the real CMS against a fresh local database for one interactive session.
require('dotenv/config');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { NestFactory } = require('@nestjs/core');
const { getConnectionToken } = require('@nestjs/mongoose');
const { hash } = require('bcryptjs');
const { legacyFixture, an } = require('./legacy-fixture');

const host = '127.0.0.1';
const port = 5187;
const name = 'cms_manual_' + randomBytes(16).toString('hex');

function configureSession() {
  if (!URL.canParse(process.env.MONGODB_URI))
    throw new Error('Invalid MONGODB_URI');
  const uri = new URL(process.env.MONGODB_URI);
  if (uri.protocol !== 'mongodb:' || uri.host !== host + ':27018')
    throw new Error('Expected local MongoDB at 127.0.0.1:27018');
  uri.pathname = '/' + name;
  uri.searchParams.set('directConnection', 'true');
  process.env.MONGODB_URI = uri.href;
  process.env.JWT_ACCESS_SECRET = randomBytes(32).toString('hex');
  process.env.JWT_REFRESH_SECRET = randomBytes(32).toString('hex');
  process.env.FRONTEND_URL = 'http://' + host + ':' + port;
  process.env.VITE_API_URL = '/api/v1';
}

async function seed(app, db, password) {
  const rows = legacyFixture();
  const digest = await hash(password, 12);
  for (const account of rows.accounts) account.password = digest;
  for (const [collection, docs] of Object.entries(rows))
    await db.collection(collection).insertMany(docs);

  const { ContentService } = require('../../src/content/content.service');
  const content = app.get(ContentService);
  const owner = String(an._id);
  const field = (key, schema) => ({ key, label: key, schema, required: true });
  const skills = field('skills', {
    type: 'array',
    items: {
      type: 'object',
      fields: [
        field('name', { type: 'text' }),
        field('level', { type: 'number', min: 0, max: 5 }),
        field('active', { type: 'boolean' }),
      ],
    },
  });
  const type = await content.create(owner, {
    name: 'Profiles',
    fields: [
      field('team', { type: 'text' }),
      field('profile', { type: 'object', fields: [skills] }),
      { ...field('internalNote', { type: 'text' }), required: false },
    ],
  });
  for (const [team, skill, level, status] of [
    ['Web', 'React', 0, 'published'],
    ['API', 'NestJS', 5, 'published'],
    ['Web', 'CSS', 3, 'draft'],
  ]) {
    await content.createEntry(owner, type.id, {
      status,
      data: {
        team,
        profile: { skills: [{ name: skill, level, active: level > 0 }] },
        internalNote: 'PRIVATE-' + skill,
      },
    });
  }
}

async function main() {
  configureSession();
  const { AppModule } = require('../../src/app.module');
  const { configureHttp } = require('../../src/common/configure-http');
  const app = await NestFactory.create(AppModule, {
    logger: false,
    abortOnError: false,
  });
  let vite;
  const db = app.get(getConnectionToken());
  const isolated = () =>
    db.name === name && db.host === host && db.port === 27018;
  try {
    if (!isolated()) throw new Error('Unexpected test database');
    console.log('Database ' + name);
    configureHttp(app);
    await app.listen(0, host);
    const password = randomBytes(12).toString('hex');
    await seed(app, db, password);

    const root = path.resolve(__dirname, '../../client');
    const vitePath = require.resolve('vite', { paths: [root] });
    const { createServer } = await import(pathToFileURL(vitePath).href);
    vite = await createServer({
      root,
      server: {
        host,
        port,
        strictPort: true,
        proxy: { '/api': await app.getUrl() },
      },
    });
    await vite.listen();
    console.log(process.env.FRONTEND_URL + '/login');
    console.log('an@example.test | binh@example.test');
    console.log('TEST_PASSWORD=' + password);
    console.log('Nhập q rồi Enter để kết thúc và xóa database của phiên này.');
    await new Promise((resolve) => {
      process.once('SIGINT', resolve);
      process.once('SIGTERM', resolve);
      process.stdin.setEncoding('utf8');
      process.stdin.on('data', (input) => {
        if (input.trim() === 'q') resolve();
      });
      process.stdin.once('end', resolve);
    });
    process.stdin.pause();
  } finally {
    try {
      await vite?.close();
      if (isolated()) {
        await db.dropDatabase();
        console.log('Đã xóa ' + name);
      }
    } finally {
      await app.close();
    }
  }
}

main().catch((error) => {
  const safe =
    /^(Missing environment variable|Invalid [A-Z_]+$|Expected local MongoDB|Unexpected test database|Port \d+ is already in use)/.test(
      error.message,
    );
  console.error(
    'CMS test failed',
    safe ? error.message : error.code || error.name,
  );
  process.exit(1);
});
