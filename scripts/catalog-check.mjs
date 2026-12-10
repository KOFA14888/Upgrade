import assert from 'node:assert/strict';
import { build } from 'esbuild';

const result = await build({
  entryPoints: ['src/data/catalog.ts'],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  loader: { '.png': 'dataurl', '.jpg': 'dataurl' },
  logLevel: 'silent',
});
const source = result.outputFiles[0].text;
const catalog = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const skinIds = new Set(catalog.SKINS.map((skin) => skin.id));
assert.ok(catalog.SKINS.length >= 1000, `Expected 1,000+ catalog variants, got ${catalog.SKINS.length}`);
assert.equal(skinIds.size, catalog.SKINS.length, 'Skin IDs must be unique');
assert.ok(catalog.CASES.length > 100, `Expected more than 100 cases, got ${catalog.CASES.length}`);
for (const c of catalog.CASES) {
  assert.ok(c.items.length > 0, `Case ${c.id} has no drops`);
  for (const item of c.items) {
    assert.ok(skinIds.has(item.skinId), `Case ${c.id} references missing skin ${item.skinId}`);
    assert.ok(Number.isFinite(item.w) && item.w > 0, `Case ${c.id} has invalid drop weight`);
  }
}
console.log(`Catalog OK: ${catalog.SKINS.length} unique skin entries, ${catalog.CASES.length} cases; all case drops resolve.`);
