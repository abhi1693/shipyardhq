#!/usr/bin/env node

import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [check, ...args] = process.argv.slice(2);
const packageJson = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const scripts = packageJson.scripts;
const skillRoots = [path.join(process.env.HOME ?? '', '.agents/skills/hallmark'), path.join(process.env.HOME ?? '', '.codex/skills/hallmark')];
const browserCandidates = [
  process.env.CHROME_PATH,
  process.env.CHROMIUM_PATH,
  '/usr/bin/google-chrome-stable',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const browserPath = (await Promise.all(browserCandidates.filter(Boolean).map(async (candidate) => await exists(candidate) ? candidate : null))).find(Boolean);

function run(command, commandArgs, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, commandArgs, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32', ...options });
    child.on('error', (error) => { console.error(error.message); resolve(127); });
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

async function exists(file) {
  try { await access(file); return true; } catch { return false; }
}

async function findHallmark() {
  for (const base of skillRoots) {
    const script = path.join(base, 'scripts/sloplint.mjs');
    if (await exists(script)) return { base, script };
  }
  return null;
}

function requiredArgs() {
  const files = args.filter((value, index) => !value.startsWith('--') && args[index - 1] !== '--url');
  let url = args.find((value) => value.startsWith('--url='))?.slice(6);
  if (!url && args.includes('--url')) url = args[args.indexOf('--url') + 1];
  return { files, url };
}

async function preflight() {
  const branch = (await run('git', ['branch', '--show-current']));
  const commit = (await run('git', ['rev-parse', '--short', 'HEAD']));
  console.log(`Checkout: ${root}`);
  console.log(`Node: ${process.version}; required: ${packageJson.engines?.node ?? 'unspecified'}`);
  console.log(`Design skills: ${skillRoots.join(', ')}`);
  console.log(`Browser: ${browserPath ?? 'not found (set CHROME_PATH)'}`);
  console.log(`Available commands: ${Object.keys(scripts).filter((name) => /^(dev|build|lint)$/.test(name)).join(', ')}`);
  const hallmark = await findHallmark();
  console.log(`Hallmark: ${hallmark ? hallmark.script : 'BLOCKED (skill script not found)'}`);
  console.log(`Unslop: ${await exists(path.join(process.env.HOME ?? '', '.codex/skills/unslop/SKILL.md')) ? 'available' : 'BLOCKED (skill not found)'}`);
  if (!hallmark) process.exitCode = 2;
  void branch; void commit;
}

async function capture() {
  const { url } = requiredArgs();
  const target = url ?? process.env.DESIGN_URL;
  if (!target) throw new Error('Pass --url <url> or set DESIGN_URL');
  if (!browserPath) throw new Error('Capture requires Chrome. Set CHROME_PATH to its executable path.');
  const destination = path.resolve(root, process.env.DESIGN_CAPTURE_DIR ?? 'artifacts/design-captures');
  await mkdir(destination, { recursive: true });
  const widths = [320, 390, 768, 1024, 1440];
  const captureProgram = `
    const { chromium } = require('playwright');
    (async () => {
      const browser = await chromium.launch({ executablePath: process.env.DESIGN_CHROME_PATH, headless: true, args: ['--no-sandbox'] });
      const page = await browser.newPage();
      const url = process.env.DESIGN_CAPTURE_URL;
      const widths = JSON.parse(process.env.DESIGN_CAPTURE_WIDTHS);
      const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
      if (!response || !response.ok()) throw new Error('Page returned ' + (response?.status() ?? 'no response'));
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight) { scrollTo(0, y); await new Promise(r => setTimeout(r, 100)); } scrollTo(0, 0); });
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
        const base = new URL(url).pathname.replace(/[^a-z0-9]+/gi, '-') || 'root';
        await page.screenshot({ path: require('node:path').join(process.env.DESIGN_CAPTURE_DIR, base + '-' + width + '-viewport.png') });
        await page.screenshot({ path: require('node:path').join(process.env.DESIGN_CAPTURE_DIR, base + '-' + width + '-full.png'), fullPage: true });
      }
      console.log('Captured ' + widths.length + ' viewports and full pages from ' + url + ' into ' + process.env.DESIGN_CAPTURE_DIR);
      await browser.close();
    })().catch(error => { console.error(error.message); process.exitCode = 1; });
  `;
  return run(process.execPath, ['-e', captureProgram], { env: { ...process.env, DESIGN_CHROME_PATH: browserPath, DESIGN_CAPTURE_URL: target, DESIGN_CAPTURE_WIDTHS: JSON.stringify(widths), DESIGN_CAPTURE_DIR: destination } });
}

async function lint() {
  const { files, url } = requiredArgs();
  if (!files.length) throw new Error('Pass one or more changed files');
  const hallmark = await findHallmark();
  if (!hallmark) throw new Error('Hallmark lint BLOCKED: sloplint.mjs was not found in ~/.agents/skills/hallmark or ~/.codex/skills/hallmark');
  const genre = process.env.DESIGN_GENRE ?? 'modern-minimal';
  const lintArgs = [hallmark.script, ...files, '--genre', genre, '--render'];
  if (url) lintArgs.push('--url', url);
  return run(process.execPath, lintArgs);
}

async function performance() {
  const { url } = requiredArgs();
  const target = url ?? process.env.DESIGN_URL;
  if (!target) throw new Error('Pass --url <url> or set DESIGN_URL');
  if (!browserPath) throw new Error('Performance capture requires Chrome. Set CHROME_PATH to its executable path.');
  const lighthouseBin = path.join(root, 'node_modules/.bin/lighthouse');
  if (!(await exists(lighthouseBin))) throw new Error('Lighthouse is not installed in this checkout. Install it as a dev dependency or provide a local Lighthouse CLI before running design:performance.');
  const reports = path.resolve(root, process.env.DESIGN_REPORT_DIR ?? 'artifacts/design-performance');
  await mkdir(reports, { recursive: true });
  const results = [];
  const requestedCategories = ['performance', 'accessibility', 'best-practices', 'seo', 'agentic-browsing'];
  for (const device of ['mobile', 'desktop']) {
    for (let runNumber = 1; runNumber <= 3; runNumber += 1) {
      const output = path.join(reports, `${device}-${runNumber}.json`);
      const lighthouseArgs = [target, '--output=json', `--output-path=${output}`, '--chrome-flags=--headless --no-sandbox', '--only-categories', requestedCategories.join(',')];
      if (device === 'desktop') lighthouseArgs.push('--preset=desktop');
      if (browserPath) lighthouseArgs.push(`--chrome-path=${browserPath}`);
      const result = await run(lighthouseBin, lighthouseArgs);
      if (result !== 0) return result;
      const report = JSON.parse(await readFile(output, 'utf8'));
      results.push({
        device,
        run: runNumber,
        scores: Object.fromEntries(Object.entries(report.categories).map(([name, value]) => [name, value.score === null ? null : Math.round(value.score * 100)])),
        audits: Object.fromEntries(Object.entries(report.categories).map(([name, category]) => [name, Object.fromEntries(category.auditRefs.map(({ id }) => {
          const audit = report.audits[id];
          return [id, { title: audit.title, score: audit.score, displayValue: audit.displayValue, explanation: audit.explanation }];
        }))])),
      });
    }
  }
  const summary = path.join(reports, 'summary.json');
  const categories = [...new Set(results.flatMap((entry) => [...Object.keys(entry.scores), ...Object.keys(entry.audits)]))];
  const medians = Object.fromEntries(['mobile', 'desktop'].map((device) => [device, Object.fromEntries(categories.map((category) => {
    const scores = results.filter((entry) => entry.device === device).map((entry) => entry.scores[category]).filter((score) => score !== null && score !== undefined).sort((a, b) => a - b);
    return [category, scores.length ? scores[Math.floor(scores.length / 2)] : null];
  }))]));
  await writeFile(summary, `${JSON.stringify({ url: target, categories, reports: results, medians }, null, 2)}\n`);
  console.log(`Lighthouse medians saved to ${summary}`);
}

async function verify() {
  const checklist = path.resolve(root, args.find((value) => !value.startsWith('--')) ?? 'artifacts/design-reviews/current/review.md');
  if (!(await exists(checklist))) throw new Error(`Verification checklist not found: ${checklist}. Pass a review markdown file.`);
  const content = await readFile(checklist, 'utf8');
  const required = ['design:preflight', 'design:capture', 'design:lint', 'design:performance', 'design:verify'];
  const missing = required.filter((script) => !scripts[script]);
  if (missing.length) throw new Error(`Missing package scripts: ${missing.join(', ')}`);
  const statuses = ['PASS', 'FAIL', 'BLOCKED', 'N/A'];
  const headings = [...content.matchAll(/^#{1,4}\s+(.+)$/gm)].map((match) => match[1]);
  const absent = ['Target', 'Baseline', 'Research', 'Alternatives', 'Acceptance', 'Gate results'].filter((heading) => !headings.some((value) => value.toLowerCase().includes(heading.toLowerCase())));
  if (absent.length) throw new Error(`Review is missing required sections: ${absent.join(', ')}`);
  const gateLines = content.split('\n').filter((line) => /\b(PASS|FAIL|BLOCKED|N\/A)\b/.test(line));
  if (!gateLines.length || gateLines.some((line) => !statuses.some((status) => line.includes(status)))) throw new Error('Review must report each applicable gate as PASS, FAIL, BLOCKED, or N/A');
  console.log(`Verified design review structure: ${checklist}`);
}

try {
  const actions = { preflight, capture, lint, performance, verify };
  if (!actions[check]) throw new Error(`Usage: node scripts/design-checks.mjs <${Object.keys(actions).join('|')}> [options]`);
  const result = await actions[check]();
  if (typeof result === 'number') process.exitCode = result;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
