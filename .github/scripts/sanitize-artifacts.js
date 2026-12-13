// Prepares what CI may upload from a public repository.
//
//   node sanitize-artifacts.js            copy the safe, redacted text results to public-artifacts/
//   node sanitize-artifacts.js --filter   redact stdin to stdout (for the job log and run log)
//
// Only the files listed in `route` are ever copied; everything else stays where it is. Pictures,
// videos and traces are never copied: no text search can tell what they show, and the demo is
// shared, so they may hold other people's data. The originals are only read. On any failure
// public-artifacts/ is left absent, so there is nothing to upload.
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const { readZip } = require('./zip');

const OUT = 'public-artifacts';
const REPORT = 'playwright-report/index.html';
const MASK = '[redacted]';

/** Values that are secret wherever they appear. Group 1 is the value. */
const SECRET_VALUES = [
  /orangehrm=([A-Za-z0-9%,._-]{16,})/g,
  /"name":\s*"orangehrm",\s*"value":\s*"([^"\\]{16,})"/g,
  /:token\\*"?\s*[=:]\s*\\*"?(?:&quot;)?\\*"?([A-Za-z0-9._~+/-]{20,})/g,
  /_token=([A-Za-z0-9._%~+/-]{20,})/g,
  /_token\\*"[^<>{}[\]]{0,80}?(?:value|__playwright_value_)\\*"\s*:\s*\\*"([A-Za-z0-9._~+/-]{20,})/g,
  /name=\\*"_token\\*"[^<>]{0,80}?value=\\*"([A-Za-z0-9._~+/-]{20,})/g,
  /(Aa1(?:!|%21)[A-Za-z0-9_-]{12})/g,
  /Bearer ([A-Za-z0-9._-]{16,})/g,
  /(gh[pousr]_[A-Za-z0-9]{20,})/g,
];

/** Secrets recognised by where they sit; only that spot is redacted. Groups: before, value. */
const SECRET_PLACES = [
  /("name":\s*"(?:cookie|set-cookie|authorization)",\s*"value":\s*")((?:\\.|[^"\\])+)/gi,
  /(\b(?:set-cookie|cookie|authorization): )([^\r\n"<]+)/gi,
  /((?:password|confirmPassword)=)([^&"'\\\s<]+)/g,
  /("(?:password|confirmPassword)"\s*:\s*")((?:\\.|[^"\\])+)/g,
  /(\\"(?:password|confirmPassword)\\"\s*:\s*\\")((?:[^"\\])+)/g,
  /(textbox "[^"\n]*[Pp]assword[^"\n]*"[^:\n]*: )([^\n]+)/g,
];

/** The configured password, as it may be written in JSON, a URL or XML. */
function knownSecrets(password) {
  const xml = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
  return new Set([
    password,
    JSON.stringify(password).slice(1, -1),
    encodeURIComponent(password),
    password.replace(/[&<>"']/g, (character) => xml[character]),
  ]);
}

/** Adds every secret value found in the text to the set. */
function collect(text, secrets) {
  for (const pattern of SECRET_VALUES) {
    for (const [, value] of text.matchAll(pattern)) {
      if (value !== MASK) secrets.add(value);
    }
  }
}

function redact(text, secrets) {
  let result = text;
  // Longest first, so a secret that contains another is removed whole.
  for (const secret of [...secrets].sort((a, b) => b.length - a.length)) {
    result = result.split(secret).join(MASK);
  }
  for (const pattern of SECRET_PLACES) {
    result = result.replace(pattern, (_match, before) => before + MASK);
  }
  return result;
}

function leaks(text, secrets) {
  const found = new Set();
  collect(text, found);
  if (found.size > 0 || [...secrets].some((secret) => text.includes(secret))) return true;
  return SECRET_PLACES.some((pattern) =>
    [...text.matchAll(pattern)].some(([, , value]) => !value.startsWith(MASK)),
  );
}

/** An error snapshot lists everything that was on screen, other people's records included. */
function dropPageSnapshot(text) {
  return text.replace(
    /# Page snapshot[\s\S]*?(?=\r?\n# |$)/g,
    '# Page state\n\nRemoved: it lists what was on screen.\n',
  );
}

function decodeText(data) {
  if (data.includes(0)) throw new Error('not a text file');
  return data.toString('utf8');
}

/** Where a file goes in public-artifacts/, or why it stays behind. */
function route(file) {
  if (file === REPORT) return { to: 'report/index.html' };
  if (file === 'test-results/junit.xml') return { to: 'results/junit.xml' };
  if (/^test-results\/logs\/[^/]+\.log$/.test(file)) return { to: `logs/${path.basename(file)}` };
  const failure = /^test-results\/artifacts\/([^/]+)\/error-context\.md$/.exec(file);
  if (failure) return { to: `errors/${failure[1]}/error-context.md`, prepare: dropPageSnapshot };

  if (/\.(png|jpe?g|gif)$/i.test(file)) return { why: 'screenshot: its contents cannot be checked' };
  if (/\.(webm|mp4)$/i.test(file)) return { why: 'video: its contents cannot be checked' };
  if (/trace[^/]*\.zip$|\.(trace|network)$/i.test(file) || file.startsWith('playwright-report/data/')) {
    return { why: 'trace or report attachment: holds screen images, page content or sessions' };
  }
  if (file.startsWith('playwright-report/trace/')) return { why: 'trace viewer: not needed' };
  return { why: 'not on the list of publishable files' };
}

/** True for an attachment whose picture or video is stored inside the report itself. */
function holdsMedia(value) {
  if (typeof value === 'string') return /data:(image|video)\//.test(value);
  if (value === null || typeof value !== 'object') return false;
  if (/^(image|video)\//.test(value.contentType) && value.body !== undefined) return true;
  return Object.values(value).some(holdsMedia);
}

/** The report page embeds its results as a zip. It is published unchanged or not at all. */
function checkReport(html, secrets) {
  const embedded = /data:application\/zip;base64,([A-Za-z0-9+/=]+)/.exec(html);
  if (!embedded) return 'no readable report data';
  const entries = readZip(Buffer.from(embedded[1], 'base64'));
  const texts = entries.map((entry) => decodeText(entry.data));
  if ([...secrets].some((secret) => html.includes(secret))) return 'holds a secret';
  // Looked for in the results: the viewer's own code has an image of its own.
  if (texts.some((text) => holdsMedia(JSON.parse(text)))) return 'embeds a picture or video';
  // The patterns are searched in the results only: the viewer's own code is Playwright's.
  if (texts.some((text) => leaks(text, secrets) || text.includes('# Page snapshot'))) {
    return 'holds a secret or a page snapshot';
  }
  return undefined;
}

function walk(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap((item) => {
    const full = `${folder}/${item.name}`;
    // Links are neither followed nor copied.
    if (item.isDirectory()) return walk(full);
    return item.isFile() ? [full] : [];
  });
}

function summarise({ retained, redacted, excluded }) {
  const reasons = new Map();
  for (const { why } of excluded) reasons.set(why, (reasons.get(why) ?? 0) + 1);
  return [
    '# Artifact safety summary',
    '',
    `Uploaded unchanged: ${retained.length}. Uploaded redacted: ${redacted.length}. Kept back: ${excluded.length}.`,
    '',
    'Screenshots, videos and traces are never uploaded. They stay on the machine that ran the tests.',
    '',
    ...retained.map((file) => `- unchanged: ${file}`),
    ...redacted.map((file) => `- redacted: ${file}`),
    ...[...reasons].map(([why, count]) => `- kept back ${count}: ${why}`),
    '',
  ].join('\n');
}

function stage(password) {
  const partial = `${OUT}.partial`;
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.rmSync(partial, { recursive: true, force: true });
  if (!password) throw new Error('ORANGEHRM_PASSWORD is needed to find it in the artifacts.');

  const files = ['test-results', 'playwright-report'].flatMap(walk).sort();
  const secrets = knownSecrets(password);
  const excluded = [];
  const wanted = [];
  // First pass: learn every secret, so a value found in one file is redacted in all of them.
  for (const file of files) {
    const target = route(file);
    if (!target.to) {
      excluded.push({ file, why: target.why });
      continue;
    }
    try {
      const text = decodeText(fs.readFileSync(file));
      collect(text, secrets);
      wanted.push({ file, text, ...target });
    } catch {
      excluded.push({ file, why: 'could not be read as text' });
    }
  }

  const retained = [];
  const redacted = [];
  let report = false;
  fs.mkdirSync(partial);
  for (const { file, text, to, prepare } of wanted) {
    let result = text;
    if (file === REPORT) {
      let problem;
      try {
        problem = checkReport(text, secrets);
      } catch {
        problem = 'report data could not be checked';
      }
      if (problem) {
        excluded.push({ file, why: `report: ${problem}` });
        continue;
      }
      report = true;
    } else {
      result = redact(prepare ? prepare(text) : text, secrets);
      if (leaks(result, secrets)) {
        excluded.push({ file, why: 'still looks sensitive after redaction' });
        continue;
      }
    }
    fs.mkdirSync(path.dirname(`${partial}/${to}`), { recursive: true });
    fs.writeFileSync(`${partial}/${to}`, result);
    (result === text ? retained : redacted).push(to);
  }

  const summary = summarise({ retained, redacted, excluded });
  fs.writeFileSync(`${partial}/SUMMARY.md`, summary);
  // Appears under its real name only when complete.
  fs.renameSync(partial, OUT);
  return { summary, report, excluded };
}

async function filter(password) {
  if (!password) throw new Error('ORANGEHRM_PASSWORD is needed to remove it from the output.');
  const secrets = knownSecrets(password);
  for await (const line of readline.createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    collect(line, secrets);
    process.stdout.write(`${redact(line, secrets)}\n`);
  }
}

async function main() {
  const password = process.env.ORANGEHRM_PASSWORD;
  if (process.argv.includes('--filter')) return filter(password);

  const { summary, report } = stage(password);
  console.log(summary);
  const { GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: page } = process.env;
  if (output) fs.appendFileSync(output, `report=${report}\n`);
  if (page) fs.appendFileSync(page, summary);
}

module.exports = { knownSecrets, leaks };

if (require.main === module) main().catch((error) => {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.rmSync(`${OUT}.partial`, { recursive: true, force: true });
  // Error codes only for file system errors: messages can quote file contents.
  console.error(`::error::Sanitizing failed, nothing will be uploaded. ${error.code ?? error.message}`);
  process.exitCode = 1;
});
