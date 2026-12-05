#!/usr/bin/env node
/**
 * Visual comparison of the app with the SVG mockups (both are 1920 px wide).
 *
 * For each screen it renders the mockup SVG to a PNG at its own viewBox size, takes a
 * full-page screenshot of the running app at the same width, and compares them with
 * pixelmatch in two ways:
 *
 * - **Page**: the whole page on the mockup's canvas. Any vertical shift turns everything
 *   below it red, so this number mostly says how far the layout drifts.
 * - **Sections**: each card of the mockup (its `<rect>` in the SVG) against the matching
 *   element of the app, aligned at their top-left corners. The report gives the shift of
 *   the position, the difference in size and the mismatch inside the common area, which
 *   points at the section to fix.
 *
 * The report folder gets `report.md`, the page images (mockup, app, diff, 50/50 overlay)
 * and one image per section: mockup | app | diff.
 *
 * The app and the mock API must be running (`npm run start:api`, `npm start`):
 *
 *   npm run visual -- [--base http://localhost:4200] [--mockups ../DICEUS]
 *                     [--out visual-report] [--fail-above 30]
 *
 * The mockups are not in the repo (they come with the assignment): `--mockups` points to
 * their folder. The numbers are a guide, not a gate: fonts, data and live values differ
 * from the mockups, so `--fail-above` (a page mismatch in %) is off by default.
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import pixelmatch from 'pixelmatch';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

/**
 * Screens and their sections. `mockup` is the card's rect in the SVG (x, y, width,
 * height); `selector` (with `index` when it matches several) is the app's element.
 */
const SCREENS = [
  {
    name: 'dashboard',
    file: /^DASHBOARD.*\.svg$/i,
    path: '/dashboard',
    sections: [
      { name: 'header', mockup: [0, 0, 1920, 96], selector: 'app-header > header' },
      { name: 'work-queue', mockup: [138, 181, 1035, 550], selector: 'app-work-queue app-card' },
      {
        name: 'portfolio-goals',
        mockup: [1190, 181, 285, 550],
        selector: 'app-portfolio-goals app-card',
      },
      {
        name: 'quick-actions',
        mockup: [1492, 181, 285, 264],
        selector: 'app-quick-actions app-card',
      },
      {
        name: 'market-intelligence',
        mockup: [1495, 459, 285, 272],
        selector: 'app-market-intelligence app-card',
      },
      {
        name: 'my-accounts',
        mockup: [138, 773, 1656, 394],
        selector: 'app-accounts-table app-card',
      },
    ],
  },
  {
    name: 'account',
    file: /^ACCOUNT.*\.svg$/i,
    // The mockup shows Maritime Logistics Corp.
    path: '/accounts/103',
    sections: [
      {
        name: 'needs-attention',
        mockup: [1078, 210, 710, 149],
        selector: 'app-account-header section.attention',
      },
      ...['winnability', 'loss-ratio', 'premium-growth'].map((name, index) => ({
        name: `metric-${name}`,
        mockup: [135 + index * 394, 450, 377, 239],
        selector: 'app-performance-metrics li.metric',
        index,
      })),
      {
        name: 'metric-exposure',
        mockup: [1317, 450, 471, 178],
        selector: 'app-performance-metrics li.metric',
        index: 3,
      },
      {
        name: 'policies-strip',
        mockup: [123, 815, 1665, 174],
        selector: 'app-policies-strip .strip',
      },
      {
        name: 'account-status',
        mockup: [138, 1074, 960, 159],
        selector: 'app-account-status .panel',
        index: 0,
      },
      {
        name: 'compliance',
        mockup: [1115, 1074, 673, 159],
        selector: 'app-account-status .panel',
        index: 1,
      },
      {
        name: 'account-details',
        mockup: [143, 1368, 1645, 1053],
        selector: 'app-account-details .details',
      },
      {
        name: 'communication',
        mockup: [143, 2525, 1645, 726],
        selector: 'app-communication .panel',
      },
      {
        name: 'policies-table',
        mockup: [143, 3355, 1645, 461],
        selector: 'app-policies-table .panel',
      },
    ],
  },
];

const THRESHOLD = 0.1;

const { values: args } = parseArgs({
  options: {
    base: { type: 'string', default: 'http://localhost:4200' },
    mockups: { type: 'string', default: '../DICEUS' },
    out: { type: 'string', default: 'visual-report' },
    'fail-above': { type: 'string' },
  },
});
const outDir = resolve(args.out);

/** The mockup's size from its root `viewBox` (`0 0 <width> <height>`). */
function svgSize(svg) {
  const viewBox = /<svg[^>]*\sviewBox="([^"]+)"/.exec(svg)?.[1];
  const [, , width, height] = viewBox?.split(/[\s,]+/).map(Number) ?? [];
  if (!width || !height) throw new Error('The mockup has no viewBox with a size.');
  return { width: Math.round(width), height: Math.round(height) };
}

async function findMockup(pattern) {
  const file = (await readdir(args.mockups)).find((name) => pattern.test(name));
  if (!file) throw new Error(`No mockup matching ${pattern} in ${resolve(args.mockups)}.`);
  return join(args.mockups, file);
}

async function renderMockup(browser, file, size) {
  const page = await browser.newPage({ viewport: size });
  await page.goto(pathToFileURL(resolve(file)).href);
  const png = await page.screenshot();
  await page.close();
  return PNG.sync.read(png);
}

/** A full-page screenshot of the app, and the page boxes of the sections' elements. */
async function screenshotApp(browser, screen, width) {
  const context = await browser.newContext({
    viewport: { width, height: 1080 },
    reducedMotion: 'reduce',
    colorScheme: 'dark',
  });
  const page = await context.newPage();
  await page.goto(new URL(screen.path, args.base).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  // No text caret or focus ring in the shot.
  await page.addStyleTag({ content: '* { caret-color: transparent !important; }' });
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  await page.waitForTimeout(300);
  const boxes = await page.evaluate(
    (sections) =>
      sections.map(({ selector, index = 0 }) => {
        const box = document.querySelectorAll(selector)[index]?.getBoundingClientRect();
        return box && [box.x + scrollX, box.y + scrollY, box.width, box.height].map(Math.round);
      }),
    screen.sections,
  );
  const png = await page.screenshot({ fullPage: true });
  await context.close();
  return { image: PNG.sync.read(png), boxes };
}

/** The `[x, y, width, height]` area of `image` as a new image; outside it, opaque black. */
function crop(image, [x, y, width, height]) {
  const out = new PNG({ width, height });
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const to = (row * width + col) * 4;
      const sx = x + col;
      const sy = y + row;
      if (sx < 0 || sy < 0 || sx >= image.width || sy >= image.height) {
        out.data.set([0, 0, 0, 255], to);
      } else {
        const from = (sy * image.width + sx) * 4;
        out.data.set(image.data.subarray(from, from + 3), to);
        out.data[to + 3] = 255;
      }
    }
  }
  return out;
}

/** Images side by side, 16 px apart. */
function sideBySide(images) {
  const gap = 16;
  const width = images.reduce((sum, image) => sum + image.width, 0) + gap * (images.length - 1);
  const height = Math.max(...images.map((image) => image.height));
  const out = new PNG({ width, height });
  out.data.fill(255);
  let left = 0;
  for (const image of images) {
    for (let row = 0; row < image.height; row++) {
      const from = row * image.width * 4;
      out.data.set(image.data.subarray(from, from + image.width * 4), (row * width + left) * 4);
    }
    left += image.width + gap;
  }
  return out;
}

function overlay(a, b) {
  const out = new PNG({ width: a.width, height: a.height });
  for (let i = 0; i < a.data.length; i++) out.data[i] = (a.data[i] + b.data[i]) >> 1;
  return out;
}

/** Changed pixels of two same-size images, and the diff image (changes in red). */
function compare(a, b) {
  const diff = new PNG({ width: a.width, height: a.height });
  const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
    threshold: THRESHOLD,
    includeAA: false,
    alpha: 0.2,
  });
  return { share: changed / (a.width * a.height), diff };
}

const percent = (share) => `${(share * 100).toFixed(1)}%`;
const signed = (value) => (value > 0 ? `+${value}` : String(value));

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
const lines = [
  '# Visual comparison with the mockups',
  '',
  `App: ${args.base} · pixelmatch threshold ${THRESHOLD}, anti-aliasing ignored.`,
  'Section shifts and size differences are app minus mockup, in px; the mismatch is within',
  'the area both share, aligned at the top-left corner.',
  '',
];
const pageShares = [];

try {
  for (const screen of SCREENS) {
    const file = await findMockup(screen.file);
    const size = svgSize(await readFile(file, 'utf8'));
    const mockup = await renderMockup(browser, file, size);
    const app = await screenshotApp(browser, screen, size.width);

    // The page on the mockup's canvas: a longer page is cut, a shorter one padded.
    const page = compare(mockup, crop(app.image, [0, 0, size.width, size.height]));
    pageShares.push(page.share);
    await writeFile(join(outDir, `${screen.name}-mockup.png`), PNG.sync.write(mockup));
    await writeFile(join(outDir, `${screen.name}-app.png`), PNG.sync.write(app.image));
    await writeFile(join(outDir, `${screen.name}-diff.png`), PNG.sync.write(page.diff));
    await writeFile(
      join(outDir, `${screen.name}-overlay.png`),
      PNG.sync.write(overlay(mockup, crop(app.image, [0, 0, size.width, size.height]))),
    );

    lines.push(
      `## ${screen.name} (\`${screen.path}\`)`,
      '',
      `Page: mockup ${size.width} x ${size.height}, app ${app.image.width} x ${app.image.height};`,
      `mismatch **${percent(page.share)}** (\`${screen.name}-diff.png\`, \`${screen.name}-overlay.png\`).`,
      '',
      '| Section | Mockup (x, y, w, h) | App (x, y, w, h) | Shift (x, y) | Size (w, h) | Mismatch |',
      '| --- | --- | --- | --- | --- | --- |',
    );

    for (const [i, section] of screen.sections.entries()) {
      const box = app.boxes[i];
      const [mx, my, mw, mh] = section.mockup;
      if (!box) {
        lines.push(`| ${section.name} | ${section.mockup.join(', ')} | not found | | | |`);
        continue;
      }
      const [ax, ay, aw, ah] = box;
      const width = Math.min(mw, aw);
      const height = Math.min(mh, ah);
      const mockupPart = crop(mockup, [mx, my, width, height]);
      const appPart = crop(app.image, [ax, ay, width, height]);
      const result = compare(mockupPart, appPart);
      await writeFile(
        join(outDir, `${screen.name}-${section.name}.png`),
        PNG.sync.write(
          sideBySide([crop(mockup, section.mockup), crop(app.image, box), result.diff]),
        ),
      );
      lines.push(
        `| ${section.name} | ${section.mockup.join(', ')} | ${box.join(', ')} | ` +
          `${signed(ax - mx)}, ${signed(ay - my)} | ${signed(aw - mw)}, ${signed(ah - mh)} | ` +
          `${percent(result.share)} |`,
      );
    }
    lines.push('');
    console.log(`${screen.name}: page mismatch ${percent(page.share)}`);
  }
} finally {
  await browser.close();
}

await writeFile(join(outDir, 'report.md'), lines.join('\n'));
console.log(`Report: ${join(outDir, 'report.md')}`);

const limit = args['fail-above'] === undefined ? null : Number(args['fail-above']) / 100;
if (limit !== null && pageShares.some((share) => share > limit)) {
  console.error(`Page mismatch above ${percent(limit)}.`);
  process.exitCode = 1;
}
