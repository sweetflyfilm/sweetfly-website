// Daily snapshot of the Follow page's board, so search engines can read it (Grant 2026-12-03:
// festivals should help SEO, but nobody should be sent to a separate festivals page).
//
// Loads follow.html in headless Chromium against the live OS feeds, copies the finished board
// into follow.html between <!-- board:start --> and <!-- board:end -->, and writes schema.org
// Event data for each open festival between <!-- events:start --> and <!-- events:end -->.
// Visitors still get the live board: the page's own script replaces the snapshot on load.
// Contact emails are left out of the snapshot (static HTML is what spam bots read).
//
// Run: node scripts/prerender-follow.mjs   (needs the playwright package; the GitHub Action installs it)
// Changes nothing if either feed fails, so a bad night never blanks the board.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = path.join(root, 'follow.html');
const FESTIVALS_API = 'https://os.sweetflyfilm.org/api/festivals';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

function replaceBetween(text, name, inner) {
  const start = `<!-- ${name}:start -->`, end = `<!-- ${name}:end -->`;
  const a = text.indexOf(start), b = text.indexOf(end);
  if (a < 0 || b < a) throw new Error(`Markers for ${name} not found in follow.html`);
  return text.slice(0, a + start.length) + inner + text.slice(b);
}

let browser;
try {
  const feed = await (await fetch(FESTIVALS_API, { signal: AbortSignal.timeout(20000) })).json();
  if (!feed.ok || !Array.isArray(feed.festivals)) throw new Error('Festival feed failed');

  browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`${base}/follow.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body[data-board]', { timeout: 45000 });
  const snap = await page.evaluate(() => {
    if (document.body.dataset.board !== 'ready') return null;
    const board = document.getElementById('board').cloneNode(true);
    board.querySelectorAll('.sf-mail').forEach(n => n.remove());
    board.querySelectorAll('details[open]').forEach(n => n.removeAttribute('open'));
    return {
      html: board.innerHTML,
      posts: board.querySelectorAll('article:not(.is-fest)').length,
      fests: board.querySelectorAll('article.is-fest').length,
    };
  });
  if (!snap) throw new Error('The live board did not load');
  if (!snap.posts) throw new Error('The board came back with no posts; keeping the old snapshot');
  if (feed.festivals.length && !snap.fests) throw new Error('Festivals missing from the board; keeping the old snapshot');

  const events = feed.festivals.filter(f => f.festival_start).map(f => ({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: f.full_name || f.name,
    startDate: f.festival_start,
    endDate: f.festival_end || f.festival_start,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    ...(f.place ? { location: { '@type': 'Place', name: f.place, address: f.place } } : {}),
    ...(f.logo ? { image: f.logo } : {}),
    url: f.website || f.submit_url || `https://sweetflyfilm.com/follow.html#fest-${f.id}`,
    description: `${f.full_name || f.name}${f.place ? `, ${f.place}` : ''}. ${f.deadline.label} submission deadline ${f.deadline.date}${f.deadline.fee ? ` (${f.deadline.fee})` : ''}.`,
  }));
  const ld = events.length ? `\n<script type="application/ld+json">${JSON.stringify(events).replace(/</g, '\\u003c')}</script>\n` : '';

  let html = fs.readFileSync(pagePath, 'utf8');
  html = replaceBetween(html, 'board', snap.html);
  html = replaceBetween(html, 'events', ld);
  fs.writeFileSync(pagePath, html);
  console.log(`Snapshot: ${snap.posts} posts, ${snap.fests} festivals, ${events.length} events`);
} catch (error) {
  console.log(`No change: ${error.message}`);
} finally {
  await browser?.close();
  server.close();
}
