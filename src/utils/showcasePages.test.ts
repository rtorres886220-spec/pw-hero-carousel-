/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { SHOWCASE_PAGES } from '../data/showcasePages';
import { WORK_PROJECTS } from '../data/studioData';

const PUBLIC_DIR = new URL('../../public', import.meta.url).pathname;
const MAX_OVERLAP_ROWS = 8;

/** Pixel size from a WebP file header (lossy, lossless or extended). */
function webpSize(file: string): { width: number; height: number } {
  const b = readFileSync(file);
  assert.equal(b.toString('ascii', 0, 4), 'RIFF', `${file} is not RIFF`);
  assert.equal(b.toString('ascii', 8, 12), 'WEBP', `${file} is not WebP`);
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') {
    return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8X') {
    return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
  }
  throw new Error(`${file}: unknown WebP chunk ${chunk}`);
}

test('every project opens its full page', () => {
  for (const project of WORK_PROJECTS) {
    assert.ok(SHOWCASE_PAGES[project.id], `${project.title} has no full-page capture`);
  }
  for (const id of Object.keys(SHOWCASE_PAGES)) {
    assert.ok(
      WORK_PROJECTS.some((p) => p.id === id),
      `capture ${id} belongs to no project`
    );
  }
});

test('every full-page tile exists at the size the manifest says, and the tiles run the whole page', () => {
  for (const [id, page] of Object.entries(SHOWCASE_PAGES)) {
    for (const variant of ['desktop', 'phone'] as const) {
      const capture = page[variant];
      const label = `${id} ${variant}`;
      assert.ok(capture.tiles.length > 0, `${label} has no tiles`);
      let sum = 0;
      capture.tiles.forEach((tile, i) => {
        const file = PUBLIC_DIR + tile.src;
        assert.ok(existsSync(file), `${label}: missing ${tile.src}`);
        const size = webpSize(file);
        assert.equal(size.width, capture.width, `${label}: ${tile.src} width`);
        assert.equal(size.height, tile.fileHeight, `${label}: ${tile.src} height`);
        const overlap = tile.fileHeight - tile.height;
        if (i === capture.tiles.length - 1) {
          assert.equal(overlap, 0, `${label}: last tile must not overlap past the page`);
        } else {
          assert.ok(overlap >= 1 && overlap <= MAX_OVERLAP_ROWS, `${label}: ${tile.src} overlap ${overlap}`);
        }
        sum += tile.height;
      });
      assert.equal(sum, capture.height, `${label}: tile slots must add up to the page`);
    }
  }
});
