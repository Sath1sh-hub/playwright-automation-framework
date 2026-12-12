// Builds the public GitHub Pages site from the Playwright HTML report.
// Only index.html is published, with a notice added: playwright-report/data holds screenshots, videos and snapshots.
// Fails, publishing nothing, if the report cannot be read or contains anything sensitive.
const fs = require('node:fs');
const zlib = require('node:zlib');

const SOURCE = 'playwright-report/index.html';
const TARGET = 'pages-site';

/** The report keeps its results in a zip embedded in index.html. */
function readEntries(zip) {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0) throw new Error('The embedded report data is not a zip file.');
  const entries = [];
  let at = zip.readUInt32LE(end + 16);
  for (let left = zip.readUInt16LE(end + 10); left > 0; left--) {
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const local = zip.readUInt32LE(at + 42);
    const name = zip.toString('utf8', at + 46, at + 46 + nameLength);
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const raw = zip.subarray(start, start + size);
    entries.push({ name, text: (method === 8 ? zlib.inflateRawSync(raw) : raw).toString('utf8') });
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  if (entries.length === 0) throw new Error('The embedded report data is empty.');
  return entries;
}

/** Tells readers why attachment links do not open here, and which run made the page. */
function addNotice(html) {
  const root = "<div id='root'></div>";
  if (!html.includes(root)) throw new Error('The report layout changed: cannot add the notice.');
  const { GITHUB_SERVER_URL: server, GITHUB_REPOSITORY: repository, GITHUB_RUN_ID: id } = process.env;
  const { GITHUB_RUN_NUMBER: number, GITHUB_RUN_ATTEMPT: attempt, GITHUB_SHA: sha } = process.env;
  const run = id
    ? ` From <a style="color:inherit" href="${server}/${repository}/actions/runs/${id}">run #${number}, attempt ${attempt}</a>, commit ${sha.slice(0, 7)}.`
    : '';
  const notice =
    '<p role="note" style="margin:0;padding:8px 16px;background:#fff8c5;color:#1f2328;font:14px sans-serif">' +
    'Screenshots, videos and other attachments are deliberately not published here, so their links ' +
    'do not open. Download the <b>playwright-report</b> artifact from the workflow run to see them.' +
    `${run}</p>`;
  // A function, so "$" in the report is never treated as a replacement pattern.
  return html.replace(root, () => notice + root);
}

function main() {
  const password = process.env.ORANGEHRM_PASSWORD;
  if (!password) throw new Error('ORANGEHRM_PASSWORD is needed to check the report for it.');

  const html = fs.readFileSync(SOURCE, 'utf8');
  const embedded = /data:application\/zip;base64,([A-Za-z0-9+/=]+)/.exec(html);
  if (!embedded) throw new Error(`No embedded report data found in ${SOURCE}.`);
  const entries = readEntries(Buffer.from(embedded[1], 'base64'));

  // A listing, or a run that broke before its first test, is not a result worth publishing.
  const summary = entries.find((entry) => entry.name === 'report.json');
  const { expected = 0, unexpected = 0, flaky = 0 } = JSON.parse(summary?.text ?? '{}').stats ?? {};
  if (expected + unexpected + flaky === 0) {
    throw new Error('Report not published: it contains no executed tests.');
  }

  const secrets = [password, JSON.stringify(password).slice(1, -1), encodeURIComponent(password)];
  // Searched in the report's results only: the viewer's own code is Playwright's.
  const patterns = {
    'generated test password': /Aa1![A-Za-z0-9_-]{12}/,
    'session cookie': /orangehrm=[A-Za-z0-9%,._-]{16,}|set-cookie/i,
    'access token': /Bearer [A-Za-z0-9._-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|_token["'=:\s]+[A-Za-z0-9._-]{20,}/,
    'email address': /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/,
    'page snapshot': /# Page snapshot/,
  };

  const findings = new Set();
  const outside = html.replace(embedded[0], '');
  if (secrets.some((secret) => outside.includes(secret))) findings.add('configured password in index.html');
  for (const { name, text } of entries) {
    if (secrets.some((secret) => text.includes(secret))) findings.add(`configured password in ${name}`);
    for (const [label, pattern] of Object.entries(patterns)) {
      if (pattern.test(text)) findings.add(`${label} in ${name}`);
    }
  }
  // Matched values are never printed: CI logs are public.
  if (findings.size > 0) throw new Error(`Report not published: ${[...findings].join('; ')}.`);

  fs.rmSync(TARGET, { recursive: true, force: true });
  fs.mkdirSync(TARGET);
  fs.writeFileSync(`${TARGET}/index.html`, addNotice(html));
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'ready=true\n');
  console.log(`Checked ${entries.length} report files; wrote ${TARGET}/index.html.`);
}

try {
  main();
} catch (error) {
  console.error(`::error::${error.message}`);
  process.exitCode = 1;
}
