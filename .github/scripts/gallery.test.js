// Only media a person approved may reach the public site. Every file here is made up.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { writeZip } = require('./zip');

const GALLERY = path.join(__dirname, 'gallery.js');
const PASSWORD = 'Dummy-Password-7731';
const png = (text) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.from(text)]);
const webm = (text) => Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.from(text)]);
const sha = (data) => crypto.createHash('sha256').update(data).digest('hex');

function specFile(fileName, attachments) {
  const tests = [
    {
      title: 'does a <thing>',
      path: ['Group'],
      projectName: 'chromium',
      outcome: 'expected',
      results: [{ attachments }],
    },
  ];
  return { fileName, tests };
}

function report(files) {
  const entries = [
    { name: 'report.json', data: { startTime: 0 } },
    ...files.map((data, index) => ({ name: `${index}.json`, data })),
  ];
  const zip = writeZip(entries.map((e) => ({ name: e.name, data: Buffer.from(JSON.stringify(e.data)) })));
  return `<html><body><div id='root'></div><template>data:application/zip;base64,${zip.toString('base64')}</template></body></html>`;
}

function project(t, files) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'gallery-'));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(folder, name)), { recursive: true });
    fs.writeFileSync(path.join(folder, name), content);
  }
  return folder;
}

function run(folder, ...args) {
  const env = { ...process.env, ORANGEHRM_PASSWORD: PASSWORD, GITHUB_RUN_ID: '' };
  return spawnSync(process.execPath, [GALLERY, ...args], { cwd: folder, env, encoding: 'utf8' });
}

function list(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs
    .readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile())
    .map((item) => path.relative(folder, path.join(item.parentPath, item.name)).replaceAll('\\', '/'))
    .sort();
}

const shot = png('approved picture');
const entry = (data, extra) => ({
  sha256: sha(data),
  type: 'png',
  category: 'leave',
  spec: 'e2e/leave/leave.spec.ts',
  test: 'Leave works',
  browser: 'chromium',
  label: 'result',
  captured: '2026-01-01',
  commit: 'abc1234',
  ...extra,
});
const site = (items, media) => ({
  'pages-site/index.html': report([specFile('e2e/leave/leave.spec.ts', [])]),
  'gallery/approved.json': JSON.stringify({ items }),
  ...Object.fromEntries(media.map(([name, data]) => [`gallery/media/${name}`, data])),
});

test('publishes approved media and nothing else', (t) => {
  const media = [
    [`${sha(shot)}.png`, shot],
    ['stray.png', png('never reviewed')],
    ['trace.zip', 'x'],
  ];
  const folder = project(t, site([entry(shot)], media));
  const result = run(folder, 'build');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(list(path.join(folder, 'pages-site')), ['gallery.html', 'index.html', `media/${sha(shot)}.png`]);
  const html = fs.readFileSync(path.join(folder, 'pages-site/gallery.html'), 'utf8');
  assert.ok(html.includes('does a &lt;thing&gt;') && !html.includes('<thing>'), 'names must be escaped');
  assert.ok(fs.readFileSync(path.join(folder, 'pages-site/index.html'), 'utf8').includes('href="gallery.html"'));
});

test('without approvals, publishes results and no media', (t) => {
  const folder = project(t, { 'pages-site/index.html': report([specFile('visual/a.spec.ts', [])]) });
  assert.equal(run(folder, 'build').status, 0);
  assert.deepEqual(list(path.join(folder, 'pages-site')), ['gallery.html', 'index.html']);
});

test('publishes the poster of a video only if it is the approved one', (t) => {
  const video = webm('recording');
  const still = png('still');
  const item = entry(video, { type: 'webm', poster: sha(still) });
  const files = (poster) => ({
    ...site([item], [[`${sha(video)}.webm`, video]]),
    [`gallery/posters/${sha(still)}.png`]: poster,
  });
  const good = project(t, files(still));
  assert.equal(run(good, 'build').status, 0);
  assert.ok(list(path.join(good, 'pages-site')).includes(`media/${sha(still)}.png`));
  assert.ok(fs.readFileSync(path.join(good, 'pages-site/gallery.html'), 'utf8').includes(`poster="media/${sha(still)}.png"`));

  const swapped = project(t, files(png('something else')));
  assert.notEqual(run(swapped, 'build').status, 0);
  assert.deepEqual(list(path.join(swapped, 'pages-site')), ['index.html']);
});

test('smoke, component and visual checks are results only', (t) => {
  for (const spec of ['smoke/application.spec.ts', 'e2e/components/modal.spec.ts', 'visual/a.spec.ts']) {
    const folder = project(t, site([entry(shot, { spec })], [[`${sha(shot)}.png`, shot]]));
    assert.notEqual(run(folder, 'build').status, 0, spec);
  }
});

test('any doubtful entry stops all media', (t) => {
  const big = png('x'.repeat(600 * 1024));
  const words = Buffer.from('text');
  const bad = {
    'changed after approval': [entry(png('before')), png('after'), `${sha(png('before'))}.png`],
    'not a picture': [entry(words), words],
    'too large': [entry(big), big],
    'from the visual test': [entry(png('v'), { spec: 'visual/login.visual.spec.ts' }), png('v')],
    'secret in its text': [entry(png('s'), { label: PASSWORD }), png('s')],
    'a path as its hash': [entry(png('p'), { sha256: '../../.env' }), png('p')],
  };
  for (const [why, [item, data, name = `${sha(data)}.png`]] of Object.entries(bad)) {
    const media = [
      [`${sha(shot)}.png`, shot],
      [name, data],
    ];
    const folder = project(t, site([entry(shot), item], media));
    assert.notEqual(run(folder, 'build').status, 0, why);
    assert.deepEqual(list(path.join(folder, 'pages-site')), ['index.html'], why);
  }
});

test('offers validation pictures and videos of passing browser tests, and approves by id', (t) => {
  const picture = png('validation');
  const video = webm('video');
  const data = (name, file) => ({ name, path: `data/${file}` });
  const folder = project(t, {
    'playwright-report/index.html': report([
      specFile('e2e/leave/leave.spec.ts', [
        data('01-result', 'a.png'),
        data('screenshot', 'b.png'),
        data('video', 'c.webm'),
      ]),
      specFile('visual/login.visual.spec.ts', [data('video', 'd.webm')]),
    ]),
    'playwright-report/data/a.png': picture,
    'playwright-report/data/b.png': png('automatic'),
    'playwright-report/data/c.webm': video,
    'playwright-report/data/d.webm': webm('shows the password'),
  });
  assert.equal(run(folder, 'review').status, 0);
  const offered = list(path.join(folder, 'gallery-review/media'));
  assert.deepEqual(offered, [`${sha(picture)}.png`, `${sha(video)}.webm`].sort());
  assert.ok(!fs.existsSync(path.join(folder, 'gallery')), 'reviewing must not approve');

  assert.notEqual(run(folder, 'approve').status, 0);
  assert.notEqual(run(folder, 'approve', sha(png('automatic')).slice(0, 12)).status, 0);
  assert.equal(run(folder, 'approve', sha(picture).slice(0, 12)).status, 0);
  assert.deepEqual(list(path.join(folder, 'gallery/media')), [`${sha(picture)}.png`]);
  // --add keeps what is already approved.
  assert.equal(run(folder, 'approve', '--add', sha(video).slice(0, 12)).status, 0);
  assert.deepEqual(list(path.join(folder, 'gallery/media')), [`${sha(picture)}.png`, `${sha(video)}.webm`].sort());
  assert.equal(run(folder, 'approve', '--none').status, 0);
  assert.deepEqual(list(path.join(folder, 'gallery/media')), []);
});
