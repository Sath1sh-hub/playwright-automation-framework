// The public evidence gallery on GitHub Pages.
//
//   node gallery.js review [folder]   copy a local run's screenshots and videos to gallery-review/
//   node gallery.js approve <id>...   publish exactly these; --none withdraws all of them
//   node gallery.js approve --add <id>...   publish these as well as the ones already approved
//   node gallery.js poster <id>       cut a still picture from an approved video's last moments
//   node gallery.js build             add gallery.html and the approved media to pages-site/
//
// No program can tell what a picture shows, and the demo is shared. So media is published only if a
// person looked at that exact file: gallery/approved.json lists SHA-256 hashes, and a file that is
// not listed, or has changed, is never copied. Screenshots and videos made in CI are not published.
const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { readZip } = require('./zip');
const { knownSecrets, leaks } = require('./sanitize-artifacts');

const MANIFEST = 'gallery/approved.json';
const MEDIA = 'gallery/media';
const POSTERS = 'gallery/posters';
const REVIEW = 'gallery-review';
const SITE = 'pages-site';
const REPOSITORY = 'Sath1sh-hub/playwright-automation-framework';

const MB = 1024 * 1024;
const LIMITS = { png: 0.5 * MB, webm: 3 * MB, total: 30 * MB, items: 80 };
const MAGIC = { png: [0x89, 0x50, 0x4e, 0x47], webm: [0x1a, 0x45, 0xdf, 0xa3] };

/** Visual, API, smoke and component checks are results only: no media of theirs is published. */
const CATEGORIES = [
  ['authentication', 'Authentication', /^e2e\/authentication\//, 'Signing in and out, rejected logins and protected pages.'],
  ['employees', 'Employee management', /^e2e\/employees\//, 'Adding, finding, editing and deleting employees.'],
  ['users', 'User administration', /^e2e\/admin\//, 'Creating accounts, roles and access limits.'],
  ['leave', 'Leave management', /^e2e\/leave\//, 'Assigning, applying for, approving and rejecting leave.'],
  ['directory', 'Directory', /^e2e\/directory\//, 'Finding people in the company directory.'],
  ['visual', 'Visual validation', /^visual\//, 'Layout compared with a stored picture.'],
  ['other', 'Smoke, API and component checks', /./, 'Availability, API contract and reusable component checks.'],
];
const category = (spec) => CATEGORIES.find(([, , pattern]) => pattern.test(spec))[0];
const RESULTS_ONLY = ['visual', 'other'];
const publishable = (spec, browser) => browser !== 'api' && !RESULTS_ONLY.includes(category(spec));

const sha256 = (data) => crypto.createHash('sha256').update(data).digest('hex');
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ENTITIES[character]);
const readable = (label) => label.replace(/^\d+-/, '').replaceAll('-', ' ');

/** The results embedded in a Playwright HTML report. */
function readReport(file) {
  const embedded = /data:application\/zip;base64,([A-Za-z0-9+/=]+)/.exec(fs.readFileSync(file, 'utf8'));
  if (!embedded) throw new Error(`No report data in ${file}.`);
  const entries = readZip(Buffer.from(embedded[1], 'base64'));
  const json = (entry) => JSON.parse(entry.data.toString('utf8'));
  return {
    summary: json(entries.find((entry) => entry.name === 'report.json')),
    files: entries.filter((entry) => entry.name !== 'report.json').map(json),
  };
}

const testsOf = (report) =>
  report.files.flatMap((file) =>
    file.tests.map((test) => ({
      spec: file.fileName.replaceAll('\\', '/'),
      name: [...test.path, test.title].join(' › '),
      browser: test.projectName,
      outcome: test.outcome,
      results: test.results,
    })),
  );

/** Why this file may not be published, or undefined. */
function problemWith(data, type) {
  if (!MAGIC[type]) return 'not a PNG or WebM file';
  if (!MAGIC[type].every((byte, index) => data[index] === byte)) return `not really a ${type} file`;
  if (data.length > LIMITS[type]) return 'too large';
  return undefined;
}

/** The checkout that was reviewed, shown next to each published file. */
function commit() {
  try {
    const git = (...args) =>
      execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const changed = git('status', '--porcelain') ? ' with local changes' : '';
    return git('rev-parse', '--short', 'HEAD') + changed;
  } catch {
    return 'unknown';
  }
}

// ---------------------------------------------------------------- review and approve

function review(source = '.') {
  const folder = path.join(source, 'playwright-report');
  const report = readReport(path.join(folder, 'index.html'));
  const captured = new Date(report.summary.startTime).toISOString().slice(0, 10);
  const checkout = commit();
  fs.rmSync(REVIEW, { recursive: true, force: true });
  fs.mkdirSync(`${REVIEW}/media`, { recursive: true });

  const candidates = [];
  const seen = new Set();
  let skipped = 0;
  for (const test of testsOf(report)) {
    // One browser is enough: the others would repeat the same pictures.
    if (test.browser !== 'chromium' || test.outcome !== 'expected') continue;
    if (!publishable(test.spec, test.browser)) continue;
    for (const attachment of test.results.flatMap((result) => result.attachments)) {
      // Validation screenshots are numbered; the automatic end-of-test ones would be duplicates.
      const wanted = attachment.name === 'video' || /^\d\d-/.test(attachment.name);
      if (!wanted || !/^data\/[\w-]+\.(png|webm)$/.test(attachment.path ?? '')) continue;
      const data = fs.readFileSync(path.join(folder, attachment.path));
      const type = path.extname(attachment.path).slice(1);
      const hash = sha256(data);
      if (seen.has(hash)) continue;
      seen.add(hash);
      if (problemWith(data, type)) {
        skipped++;
        continue;
      }
      fs.writeFileSync(`${REVIEW}/media/${hash}.${type}`, data);
      candidates.push({
        sha256: hash,
        type,
        category: category(test.spec),
        spec: test.spec,
        test: test.name,
        browser: test.browser,
        label: type === 'webm' ? 'Test run' : readable(attachment.name),
        captured,
        commit: checkout,
      });
    }
  }
  fs.writeFileSync(`${REVIEW}/candidates.json`, `${JSON.stringify(candidates, null, 2)}\n`);
  fs.writeFileSync(`${REVIEW}/review.html`, reviewPage(candidates));
  console.log(`${candidates.length} files to review (${skipped} too large or unreadable).`);
  console.log(`Open ${REVIEW}/review.html, tick what may be public, and run the command it shows.`);
}

function reviewPage(candidates) {
  const cards = candidates.map((item) => {
    const id = item.sha256.slice(0, 12);
    const source = `media/${item.sha256}.${item.type}`;
    const media =
      item.type === 'png'
        ? `<a href="${source}" target="_blank"><img src="${source}" loading="lazy" alt=""></a>`
        : `<video src="${source}" controls preload="metadata"></video>`;
    return `<figure>${media}<figcaption><label><input type="checkbox" value="${id}"> Publish ${id}</label><br>${escape(item.test)}<br>${escape(item.label)}</figcaption></figure>`;
  });
  return `<!doctype html><meta charset="utf-8"><title>Review evidence before publishing</title>
<style>body{font:14px sans-serif;margin:16px}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:16px}figure{margin:0;border:1px solid #ccc;padding:8px}img,video{width:100%}textarea{width:100%;height:5em}header{position:sticky;top:0;background:#fff;padding:8px 0;z-index:1}</style>
<header><b>Nothing is selected. Tick a file only after looking at all of it</b> (watch videos to the end).
Leave out anything showing a password, a real-looking person, or another user's records. Published files stay in Git history.
<textarea readonly id="command">node .github/scripts/gallery.js approve</textarea></header>
<main>${cards.join('\n')}</main>
<script>
addEventListener('change', () => {
  const ids = [...document.querySelectorAll('input:checked')].map((box) => box.value);
  document.getElementById('command').value = ['node .github/scripts/gallery.js approve', ...ids].join(' ');
});
</script>`;
}

function approve(args) {
  if (args.length === 0) throw new Error('Name the ids to publish, or --none to publish no media.');
  const none = args.length === 1 && args[0] === '--none';
  const add = args[0] === '--add';
  const ids = add ? args.slice(1) : args;
  if (ids.length === 0) throw new Error('Name the ids to add.');
  const current = readManifest();
  const candidates = none ? [] : JSON.parse(fs.readFileSync(`${REVIEW}/candidates.json`, 'utf8'));
  const chosen = (none ? [] : ids).map((id) => {
    const found = candidates.filter((item) => id.length >= 12 && item.sha256.startsWith(id));
    if (found.length !== 1) throw new Error(`No reviewed file has the id ${id}.`);
    const data = fs.readFileSync(`${REVIEW}/media/${found[0].sha256}.${found[0].type}`);
    if (sha256(data) !== found[0].sha256) throw new Error(`File ${id} changed since it was reviewed.`);
    return { item: found[0], data };
  });
  // Without --add the approved set is exactly what was named: anything else is withdrawn.
  if (!add) fs.rmSync(MEDIA, { recursive: true, force: true });
  fs.mkdirSync(MEDIA, { recursive: true });
  const items = add ? [...current] : [];
  for (const { item, data } of chosen) {
    // An entry that is already approved stays exactly as it was.
    if (items.some((other) => other.sha256 === item.sha256)) continue;
    fs.writeFileSync(`${MEDIA}/${item.sha256}.${item.type}`, data);
    items.push(current.find((other) => other.sha256 === item.sha256) ?? item);
  }
  // Posters belong to their video and are withdrawn with it.
  const posters = new Set(items.map((item) => `${item.poster}.png`));
  if (fs.existsSync(POSTERS)) {
    for (const name of fs.readdirSync(POSTERS)) if (!posters.has(name)) fs.rmSync(`${POSTERS}/${name}`);
  }
  writeManifest(items);
  console.log(`${items.length} files are approved. Commit gallery/ to publish them.`);
}

function readManifest() {
  return fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')).items : [];
}

function writeManifest(items) {
  fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
  fs.writeFileSync(MANIFEST, `${JSON.stringify({ items }, null, 2)}\n`);
}

/** A still from an approved video, so its card is not blank. The video is only read. */
async function poster(id) {
  const items = readManifest();
  const found = items.filter((item) => id?.length >= 12 && item.sha256.startsWith(id) && item.type === 'webm');
  if (found.length !== 1) throw new Error(`No approved video has the id ${id}.`);
  const data = fs.readFileSync(`${MEDIA}/${found[0].sha256}.webm`);
  if (sha256(data) !== found[0].sha256) throw new Error('The video changed since it was approved.');
  const { chromium } = require('@playwright/test');
  const browser = await chromium.launch();
  let url;
  try {
    const page = await browser.newPage();
    url = await page.evaluate(async (source) => {
      const video = document.createElement('video');
      video.muted = true;
      video.src = source;
      await new Promise((resolve) => (video.onloadeddata = resolve));
      const seek = (time) =>
        new Promise((resolve) => {
          video.onseeked = resolve;
          video.currentTime = time;
        });
      await seek(1e9); // Recordings state no length until the end has been reached once.
      await seek(video.currentTime * 0.95);
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      return canvas.toDataURL('image/png');
    }, `data:video/webm;base64,${data.toString('base64')}`);
  } finally {
    await browser.close();
  }
  const image = Buffer.from(url.split(',')[1], 'base64');
  const problem = problemWith(image, 'png');
  if (problem) throw new Error(`The poster is ${problem}.`);
  found[0].poster = sha256(image);
  fs.mkdirSync(POSTERS, { recursive: true });
  fs.writeFileSync(`${POSTERS}/${found[0].poster}.png`, image);
  writeManifest(items);
  console.log(`Wrote ${POSTERS}/${found[0].poster}.png. Look at it before committing.`);
}

// ---------------------------------------------------------------- build

function verified(file, hash, type) {
  if (!fs.lstatSync(file).isFile()) throw new Error(`${file} is not a plain file.`);
  const data = fs.readFileSync(file);
  const problem = sha256(data) === hash ? problemWith(data, type) : 'changed since it was approved';
  if (problem) throw new Error(`${file}: ${problem}.`);
  return data;
}

/** The approved files, checked one by one. Any doubt stops the whole gallery. */
function approvedMedia(secrets) {
  if (!fs.existsSync(MANIFEST)) return [];
  const { items } = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  if (!Array.isArray(items) || items.length > LIMITS.items) {
    throw new Error('The approval list is invalid or too long.');
  }
  let total = 0;
  return items.map((item) => {
    const { sha256: hash, type, spec, browser } = item;
    const text = ['category', 'spec', 'test', 'browser', 'label', 'captured', 'commit'].map((key) => {
      if (typeof item[key] !== 'string' || item[key].length > 300) {
        throw new Error(`Bad "${key}" in the approval list.`);
      }
      return item[key];
    });
    if (!/^[0-9a-f]{64}$/.test(hash) || !MAGIC[type]) {
      throw new Error('Bad hash or type in the approval list.');
    }
    if (text.some((value) => leaks(value, secrets))) throw new Error('The approval list holds a secret.');
    if (!publishable(spec, browser)) throw new Error(`Media of ${spec} may never be published.`);
    const data = verified(`${MEDIA}/${hash}.${type}`, hash, type);
    let still;
    if (item.poster !== undefined) {
      if (type !== 'webm' || !/^[0-9a-f]{64}$/.test(item.poster)) throw new Error('Bad poster in the approval list.');
      still = verified(`${POSTERS}/${item.poster}.png`, item.poster, 'png');
    }
    total += data.length + (still?.length ?? 0);
    if (total > LIMITS.total) throw new Error('The approved media is too large to publish.');
    return { ...item, category: category(spec), data, still };
  });
}

function runDetails() {
  const { GITHUB_SERVER_URL: server, GITHUB_REPOSITORY: repository, GITHUB_RUN_ID: id } = process.env;
  const { GITHUB_RUN_NUMBER: number, GITHUB_RUN_ATTEMPT: attempt, GITHUB_SHA: sha } = process.env;
  const home = `https://github.com/${repository ?? REPOSITORY}`;
  if (!id) return { home, label: 'a local gallery build (preview, not published)' };
  return {
    home,
    label: `run #${number}, attempt ${attempt}, commit ${sha.slice(0, 7)}`,
    link: `${server}/${repository}/actions/runs/${id}`,
  };
}

const STATUS = {
  expected: ['passed', 'Passed'],
  unexpected: ['failed', 'Failed'],
  flaky: ['flaky', 'Flaky'],
  skipped: ['skipped', 'Skipped'],
};

function mediaCard(item, poster) {
  const source = `media/${item.sha256}.${item.type}`;
  const description = `${item.test} (${item.browser})`;
  const still = poster ? `preload="none" poster="${poster}"` : 'preload="metadata"';
  const media =
    item.type === 'png'
      ? `<a class="shot" href="${source}"><img src="${source}" loading="lazy" alt="${escape(`${item.label}: ${description}`)}"></a>`
      : `<video src="${source}" controls playsinline ${still} aria-label="${escape(`Video: ${description}`)}"></video>`;
  return `<figure>${media}<figcaption><strong>${escape(item.label)}</strong><span>${escape(item.test)}</span><small>${escape(item.browser)} · from a local test run on ${escape(item.captured)}</small></figcaption></figure>`;
}

function section([key, title, , description], tests, media) {
  const names = new Map();
  for (const test of tests) names.set(test.name, [...(names.get(test.name) ?? []), test]);
  const tag = ({ browser, outcome }) => {
    const [style, word] = STATUS[outcome] ?? STATUS.unexpected;
    return `<b class="tag ${style}">${escape(browser)}: ${word}</b>`;
  };
  const rows = [...names].map(
    ([name, runs]) => `<li><span>${escape(name)}</span><span>${runs.map(tag).join(' ')}</span></li>`,
  );
  const posters = new Map(media.filter((m) => m.type === 'png').map((m) => [m.test, `media/${m.sha256}.png`]));
  const cards = media.map((item) =>
    mediaCard(item, item.poster ? `media/${item.poster}.png` : posters.get(item.test)),
  );
  const none = RESULTS_ONLY.includes(key) ? 'Results only: no media is published for these checks.' : 'No approved media in this section.';
  const gallery = cards.length ? `<div class="grid">${cards.join('\n')}</div>` : `<p class="empty">${none}</p>`;
  return `<section id="${key}"><h2>${title}</h2><p>${description}</p>
${gallery}
<details><summary>${names.size} tests in this run</summary><ul>${rows.join('')}</ul></details></section>`;
}

const STYLE = `:root{color-scheme:light dark;--line:#8884}
body{margin:0 auto;max-width:1200px;padding:16px;font:15px/1.5 system-ui,sans-serif}
h1{margin:0}h2{margin-top:32px;border-bottom:1px solid var(--line)}
.note{padding:8px 12px;border:1px solid var(--line);border-radius:6px}
.tiles{display:flex;flex-wrap:wrap;gap:12px}.tile{flex:1;min-width:110px;border:1px solid var(--line);border-top:4px solid;border-radius:6px;padding:8px 12px}
.tile strong{display:block;font-size:28px}.passed{border-color:#2da44e}.failed{border-color:#cf222e}.flaky{border-color:#bf8700}.skipped{border-color:#8c959f}
.scroll{overflow-x:auto}table{border-collapse:collapse;margin:16px 0}caption{text-align:left}td,th{border:1px solid var(--line);padding:4px 10px;text-align:right}
nav{display:flex;flex-wrap:wrap;gap:12px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:16px}
figure{margin:0;border:1px solid var(--line);border-radius:8px;overflow:hidden}
figure img,figure video{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#0002}
figcaption{display:flex;flex-direction:column;padding:8px 12px;overflow-wrap:anywhere}figcaption strong{text-transform:capitalize}
ul{padding:0;list-style:none}li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;border-bottom:1px solid var(--line);padding:4px 0}
.tag{font-size:12px;border:1px solid;border-radius:10px;padding:0 8px;white-space:nowrap}
.empty{opacity:.7}dialog{max-width:95vw;border:0;padding:8px}dialog img{max-width:90vw;max-height:82vh;display:block}`;

function galleryPage(report, media) {
  const run = runDetails();
  const tests = testsOf(report).map((test) => ({ ...test, category: category(test.spec) }));
  const count = (list, outcome) => list.filter((test) => test.outcome === outcome).length;
  const table = [...new Set(tests.map((test) => test.browser))].map((browser) => {
    const own = tests.filter((test) => test.browser === browser);
    const cells = Object.keys(STATUS).map((outcome) => `<td>${count(own, outcome)}</td>`);
    return `<tr><th scope="row">${escape(browser)}</th>${cells.join('')}</tr>`;
  });
  const tiles = Object.entries(STATUS).map(
    ([outcome, [style, word]]) => `<div class="tile ${style}"><strong>${count(tests, outcome)}</strong>${word}</div>`,
  );
  const shown = CATEGORIES.filter(([key]) => tests.some((test) => test.category === key));
  const sections = shown.map((entry) =>
    section(
      entry,
      tests.filter((test) => test.category === entry[0]),
      media.filter((item) => item.category === entry[0]),
    ),
  );
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Playwright evidence gallery</title><style>${STYLE}</style></head><body>
<header><h1>Playwright evidence gallery</h1>
<p>Results from ${run.link ? `<a href="${escape(run.link)}">${escape(run.label)}</a>` : escape(run.label)}.
<a href="index.html">Full HTML report</a> · <a href="${escape(run.home)}">Source code</a></p>
<p class="note">The results are from this run. Screenshots and videos are <b>not</b>: they were recorded earlier
and reviewed by a person before publishing. Each one says when. The application is a shared public demo.</p></header>
<main><div class="tiles">${tiles.join('')}</div>
<div class="scroll"><table><caption>By browser and project</caption><tr><th></th>${Object.values(STATUS).map(([, word]) => `<th>${word}</th>`).join('')}</tr>${table.join('')}</table></div>
<nav>${shown.map(([key, title]) => `<a href="#${key}">${title}</a>`).join('')}</nav>
${sections.join('\n')}
</main>
<dialog><img alt=""><form method="dialog"><button>Close</button></form></dialog>
<script>
const dialog = document.querySelector('dialog');
for (const link of document.querySelectorAll('a.shot')) {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    const image = dialog.querySelector('img');
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    dialog.showModal();
  });
}
dialog.addEventListener('click', (event) => event.target === dialog && dialog.close());
</script></body></html>`;
}

function build() {
  const page = `${SITE}/gallery.html`;
  const media = `${SITE}/media`;
  fs.rmSync(page, { force: true });
  fs.rmSync(media, { recursive: true, force: true });
  const password = process.env.ORANGEHRM_PASSWORD;
  if (!password) throw new Error('ORANGEHRM_PASSWORD is needed to check the gallery for it.');
  // Read from pages-site: that copy exists only after the report passed its checks.
  const report = readReport(`${SITE}/index.html`);
  const secrets = knownSecrets(password);
  const approved = approvedMedia(secrets);
  const html = galleryPage(report, approved);
  if ([...secrets].some((secret) => html.includes(secret))) throw new Error('The gallery page holds a secret.');

  fs.mkdirSync(media);
  for (const item of approved) {
    fs.writeFileSync(`${media}/${item.sha256}.${item.type}`, item.data);
    if (item.still) fs.writeFileSync(`${media}/${item.poster}.png`, item.still);
  }
  fs.writeFileSync(page, html);
  const index = fs.readFileSync(`${SITE}/index.html`, 'utf8');
  const link =
    '<p style="margin:0;padding:8px 16px;background:#ddf4ff;color:#1f2328;font:14px sans-serif">' +
    '<a href="gallery.html">Evidence gallery: results, screenshots and videos</a></p>';
  if (!index.includes(link)) {
    fs.writeFileSync(`${SITE}/index.html`, index.replace("<div id='root'></div>", () => `${link}<div id='root'></div>`));
  }
  const bytes = approved.reduce((sum, item) => sum + item.data.length, 0);
  console.log(`Gallery built with ${approved.length} approved files (${(bytes / MB).toFixed(1)} MB).`);
}

async function main([command, ...args]) {
  if (command === 'review') review(args[0]);
  else if (command === 'approve') approve(args);
  else if (command === 'poster') await poster(args[0]);
  else if (command === 'build') build();
  else throw new Error('Use: gallery.js review [folder] | approve [--add] <id>...|--none | poster <id> | build');
}

main(process.argv.slice(2)).catch((error) => {
  console.error(`::error::${error.message}`);
  process.exitCode = 1;
});
