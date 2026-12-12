// Safety tests for what CI publishes. Every secret here is made up.
// Run with: npm run test:security
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { writeZip } = require('./zip');

const SANITIZE = path.join(__dirname, 'sanitize-artifacts.js');
const PAGES = path.join(__dirname, 'build-pages-site.js');
const PASSWORD = 'Dummy&Pass<word>"1';
const SECRETS = {
  generated: 'Aa1!DUMMYgen12345',
  cookie: 'DUMMYCOOKIE0123456789abcdef',
  csrf: 'DUMMYCSRF0123456789abcdefghij',
  bearer: 'DUMMYBEARER0123456789abcdef',
};
const ALL = [PASSWORD, 'Dummy&amp;Pass&lt;word&gt;&quot;1', ...Object.values(SECRETS)];

const leaky = [
  `password was ${PASSWORD} and ${SECRETS.generated}`,
  `set-cookie: orangehrm=${SECRETS.cookie}; path=/`,
  `<auth-login :token="&quot;${SECRETS.csrf}&quot;">  _token=${SECRETS.csrf}`,
  `Authorization: Bearer ${SECRETS.bearer}`,
  `again, without its label: ${SECRETS.cookie}`,
].join('\n');

function report(results) {
  const zip = writeZip([
    { name: 'report.json', data: Buffer.from(JSON.stringify({ stats: { expected: 1 }, results })) },
  ]);
  return `<html><body><div id='root'></div><template>data:application/zip;base64,${zip.toString('base64')}</template></body></html>`;
}

/** A throwaway project folder holding the given files. */
function project(t, files) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'sanitize-'));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(folder, name)), { recursive: true });
    fs.writeFileSync(path.join(folder, name), content);
  }
  return folder;
}

function run(folder, script, { args = [], password = PASSWORD, input, output } = {}) {
  const env = { ...process.env, ORANGEHRM_PASSWORD: password };
  delete env.GITHUB_STEP_SUMMARY;
  env.GITHUB_OUTPUT = output ?? '';
  return spawnSync(process.execPath, [script, ...args], { cwd: folder, env, input, encoding: 'utf8' });
}

function tree(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs
    .readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile())
    .map((item) => path.relative(folder, path.join(item.parentPath, item.name)).replaceAll('\\', '/'))
    .sort();
}

const hashes = (folder, names) =>
  names.map((name) => crypto.createHash('sha256').update(fs.readFileSync(path.join(folder, name))).digest('hex'));

function assertClean(text) {
  for (const secret of ALL) assert.ok(!text.includes(secret), 'a dummy secret survived');
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 3]);
const evidence = {
  'test-results/junit.xml': `<testsuites><system-out>${leaky.replace('<auth-login', '&lt;auth-login')} Dummy&amp;Pass&lt;word&gt;&quot;1</system-out></testsuites>`,
  'test-results/logs/test-run.log': leaky,
  'test-results/artifacts/a-test/error-context.md': `# Error details\n\nboom ${PASSWORD}\n\n# Page snapshot\n\n\`\`\`yaml\n- cell "Somebody Else"\n\`\`\`\n\n# Test source\n\ncode\n`,
  'test-results/artifacts/a-test/test-failed-1.png': PNG,
  'test-results/artifacts/a-test/video.webm': PNG,
  'test-results/artifacts/a-test/trace.zip': writeZip([{ name: '0.trace', data: Buffer.from(leaky) }]),
  'test-results/evidence/chromium/a-test/01-form.png': PNG,
  'test-results/artifacts/.last-run.json': '{}',
  'test-results/session.json': `{"name":"orangehrm","value":"${SECRETS.cookie}"}`,
  'playwright-report/index.html': report(['all good']),
  'playwright-report/data/abc.png': PNG,
};

test('publishes only redacted text and leaves the originals alone', (t) => {
  const folder = project(t, evidence);
  const names = Object.keys(evidence);
  const before = hashes(folder, names);

  const result = run(folder, SANITIZE);
  assert.equal(result.status, 0, result.stderr);

  const staged = tree(path.join(folder, 'public-artifacts'));
  assert.deepEqual(staged, [
    'SUMMARY.md',
    'errors/a-test/error-context.md',
    'logs/test-run.log',
    'report/index.html',
    'results/junit.xml',
  ]);
  for (const name of staged) assertClean(fs.readFileSync(path.join(folder, 'public-artifacts', name), 'utf8'));
  assertClean(result.stdout + result.stderr);
  const context = fs.readFileSync(path.join(folder, 'public-artifacts/errors/a-test/error-context.md'), 'utf8');
  assert.ok(!context.includes('Somebody Else'), 'page content survived');
  assert.ok(context.includes('boom') && context.includes('# Test source'));
  assert.deepEqual(hashes(folder, names), before);
  assert.deepEqual(tree(folder).filter((name) => !name.startsWith('public-artifacts/')), [...names].sort());
});

test('keeps safe evidence byte for byte', (t) => {
  const safe = {
    'test-results/junit.xml': '<testsuites tests="1"/>\n',
    'test-results/logs/test-run.log': '  ok 1 signs in with valid credentials\r\n',
    'playwright-report/index.html': report(['all good']),
  };
  const folder = project(t, safe);
  assert.equal(run(folder, SANITIZE).status, 0);
  for (const [from, to] of [
    ['test-results/junit.xml', 'results/junit.xml'],
    ['test-results/logs/test-run.log', 'logs/test-run.log'],
    ['playwright-report/index.html', 'report/index.html'],
  ]) {
    assert.equal(fs.readFileSync(path.join(folder, 'public-artifacts', to), 'utf8'), safe[from]);
  }
});

test('leaves out a report that holds a secret or cannot be checked', (t) => {
  for (const html of [report([`cookie orangehrm=${SECRETS.cookie}`]), report([PASSWORD]), '<html>no data</html>',
    '<template>data:application/zip;base64,bm90IGEgemlw</template>']) {
    const folder = project(t, { 'playwright-report/index.html': html });
    const output = path.join(folder, 'output.txt');
    assert.equal(run(folder, SANITIZE, { output }).status, 0);
    assert.deepEqual(tree(path.join(folder, 'public-artifacts')), ['SUMMARY.md']);
    assert.equal(fs.readFileSync(output, 'utf8'), 'report=false\n');
  }
});

test('leaves out a report with a picture inside its results, not one in the viewer', (t) => {
  const picture = { name: 'shot', contentType: 'image/png', body: 'iVBORw0KGgo=' };
  const inside = project(t, { 'playwright-report/index.html': report([{ attachments: [picture] }]) });
  assert.equal(run(inside, SANITIZE).status, 0);
  assert.deepEqual(tree(path.join(inside, 'public-artifacts')), ['SUMMARY.md']);

  const icon = `<script>const icon = "data:image/png;base64,${'A'.repeat(4000)}"</script>`;
  const viewer = project(t, { 'playwright-report/index.html': icon + report(['all good']) });
  assert.equal(run(viewer, SANITIZE).status, 0);
  assert.ok(tree(path.join(viewer, 'public-artifacts')).includes('report/index.html'));
});

test('leaves out a binary file posing as text', (t) => {
  const folder = project(t, { 'test-results/logs/test-run.log': PNG });
  assert.equal(run(folder, SANITIZE).status, 0);
  assert.deepEqual(tree(path.join(folder, 'public-artifacts')), ['SUMMARY.md']);
});

test('a failure leaves nothing to upload', (t) => {
  const stale = { ...evidence, 'public-artifacts/old.log': 'from an earlier run' };
  const folder = project(t, stale);
  const output = path.join(folder, 'output.txt');
  assert.notEqual(run(folder, SANITIZE, { password: '', output }).status, 0);
  assert.ok(!fs.existsSync(path.join(folder, 'public-artifacts')));
  assert.ok(!fs.existsSync(output), 'must not report a publishable report');

  // Make the last step, giving the folder its real name, fail.
  const blocked = project(t, evidence);
  const preload = path.join(blocked, 'fail.js');
  fs.writeFileSync(preload, "require('node:fs').renameSync = () => { throw Object.assign(new Error('x'), { code: 'EPERM' }); };");
  const env = { ...process.env, ORANGEHRM_PASSWORD: PASSWORD, GITHUB_OUTPUT: '', GITHUB_STEP_SUMMARY: '' };
  const failed = spawnSync(process.execPath, ['--require', preload, SANITIZE], { cwd: blocked, env });
  assert.notEqual(failed.status, 0);
  assert.ok(!fs.existsSync(path.join(blocked, 'public-artifacts')));
  assert.ok(!fs.existsSync(path.join(blocked, 'public-artifacts.partial')));
});

test('redacts the job log as it is written', (t) => {
  const folder = project(t, {});
  const result = run(folder, SANITIZE, { args: ['--filter'], input: `${leaky}\nplain line\n` });
  assert.equal(result.status, 0, result.stderr);
  assertClean(result.stdout);
  assert.ok(result.stdout.includes('plain line'));
  assert.notEqual(run(folder, SANITIZE, { args: ['--filter'], password: '', input: leaky }).status, 0);
});

test('the Pages site is the report page and nothing else', (t) => {
  const folder = project(t, { ...evidence, 'pages-site/old.png': PNG });
  assert.equal(run(folder, PAGES).status, 0);
  assert.deepEqual(tree(path.join(folder, 'pages-site')), ['index.html']);

  const unsafe = project(t, { 'playwright-report/index.html': report([PASSWORD]) });
  assert.notEqual(run(unsafe, PAGES).status, 0);
  assert.ok(!fs.existsSync(path.join(unsafe, 'pages-site')));
});

test('the workflow uploads only sanitized folders, and only after sanitizing', () => {
  const workflow = fs.readFileSync(path.join(__dirname, '../workflows/playwright.yml'), 'utf8').replaceAll('\r\n', '\n');
  const steps = workflow.split(/\n(?= {6}- )/);
  const uploads = steps.filter((step) => /uses: actions\/upload-(pages-)?artifact@/.test(step));
  assert.deepEqual(uploads.map((step) => /^ +path: (.+)$/m.exec(step)[1]), ['public-artifacts/', 'pages-site/']);
  assert.match(uploads[0], /steps\.sanitize\.outcome == 'success'/);
  assert.match(uploads[1], /steps\.pages\.outputs\.ready == 'true'/);
  const pages = steps.find((step) => step.includes('id: pages\n'));
  assert.match(pages, /steps\.sanitize\.outputs\.report == 'true'/);
  assert.match(steps.find((step) => step.includes('id: sanitize\n')), /steps\.safety\.outcome == 'success'/);
  assert.match(workflow, /npm test 2>&1 \| node \.github\/scripts\/sanitize-artifacts\.js --filter \| tee/);
});
