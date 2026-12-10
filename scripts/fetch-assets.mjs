// One-off asset pipeline: matches real CS2 skins/crates from ByMykel CSGO-API
// metadata, downloads Steam CDN renders into public/img/cs and emits a TS map.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const skins = JSON.parse(await readFile('/tmp/skins.json', 'utf8'));
const crates = JSON.parse(await readFile('/tmp/crates.json', 'utf8'));

const norm = (s = '') =>
  s.toLowerCase().replace(/stattrak(tm)?/g, '').replace(/★/g, '').replace(/\s+/g, ' ').trim();

function findSkin(q) {
  const nq = norm(q);
  const exact = skins.filter((x) => norm(x.name) === nq);
  if (exact.length) return exact.sort((a, b) => Number(a.stattrak) - Number(b.stattrak))[0];
  const loose = skins.filter((x) => {
    const n = norm(x.name);
    return n.includes(nq) || (nq.length > 6 && nq.includes(n));
  });
  // prefer non-stattrak, then shortest name
  loose.sort((a, b) => Number(a.stattrak) - Number(b.stattrak) || a.name.length - b.name.length);
  return loose[0];
}

function findCrate(q) {
  const nq = norm(q);
  const exact = crates.filter((x) => norm(x.name) === nq);
  if (exact.length) return exact[0];
  const loose = crates.filter((x) => norm(x.name).includes(nq));
  loose.sort((a, b) => a.name.length - b.name.length);
  return loose[0];
}

const SKIN_TARGETS = [
  ['awp_dragon_lore', 'AWP | Dragon Lore'],
  ['ak_fire_serpent', 'AK-47 | Fire Serpent'],
  ['m4a4_howl', 'M4A4 | Howl'],
  ['ak_asiimov', 'AK-47 | Asiimov'],
  ['m4a1s_printstream', 'M4A1-S | Printstream'],
  ['de_blaze', 'Desert Eagle | Blaze'],
  ['usp_kill_confirmed', 'USP-S | Kill Confirmed'],
  ['glock_fade', 'Glock-18 | Fade'],
  ['butterfly_doppler', '★ Butterfly Knife | Doppler'],
  ['karambit_lore', '★ Karambit | Lore'],
  ['gloves_pandora', "★ Sport Gloves | Pandora's Box"],
  ['karambit_doppler', '★ Karambit | Doppler'],
  ['butterfly_fade', '★ Butterfly Knife | Fade'],
  ['m9_doppler', '★ M9 Bayonet | Doppler'],
  ['karambit_fade', '★ Karambit | Fade'],
  ['awp_gungnir', 'AWP | Gungnir'],
  ['awp_medusa', 'AWP | Medusa'],
  ['ak_wild_lotus', 'AK-47 | Wild Lotus'],
  ['m4a4_poseidon', 'M4A4 | Poseidon'],
  ['awp_lightning_strike', 'AWP | Lightning Strike'],
  ['ak_vulcan', 'AK-47 | Vulcan'],
  ['m4a1s_hyper_beast', 'M4A1-S | Hyper Beast'],
  ['awp_asiimov', 'AWP | Asiimov'],
  ['ak_redline', 'AK-47 | Redline'],
  ['m4a4_desolate_space', 'M4A4 | Desolate Space'],
  ['de_printstream', 'Desert Eagle | Printstream'],
  ['usp_printstream', 'USP-S | Printstream'],
  ['glock_water_elemental', 'Glock-18 | Water Elemental'],
  ['ak_gold_arabesque', 'AK-47 | Gold Arabesque'],
  ['awp_fade', 'AWP | Fade'],
  ['ak_inheritance', 'AK-47 | Inheritance'],
  ['p250_sand_dune', 'P250 | Sand Dune'],
  ['ak_safari_mesh', 'AK-47 | Safari Mesh'],
  ['mac10_neon_rider', 'MAC-10 | Neon Rider'],
  ['five7_candy_apple', 'Five-SeveN | Candy Apple'],
  ['p90_asiimov', 'P90 | Asiimov'],
  ['nova_antique', 'Nova | Antique'],
  ['galil_orange_ddpat', 'Galil AR | Orange DDPAT'],
  ['famas_mecha', 'FAMAS | Mecha Industries'],
  ['m4a1s_basilisk', 'M4A1-S | Basilisk'],
  ['usp_forest_leaves', 'USP-S | Forest Leaves'],
  ['glock_sand_dune', 'Glock-18 | Sand Dune'],
  ['p2000_fire_elemental', 'P2000 | Fire Elemental'],
  ['ak_neon_rider', 'AK-47 | Neon Rider'],
  ['ak_phantom_disruptor', 'AK-47 | Phantom Disruptor'],
  ['m4a4_neo_noir', 'M4A4 | Neo-Noir'],
  ['usp_neo_noir', 'USP-S | Neo-Noir'],
  ['awp_hyper_beast', 'AWP | Hyper Beast'],
  ['awp_neo_noir', 'AWP | Neo-Noir'],
  ['de_code_red', 'Desert Eagle | Code Red'],
  ['glock_bullet_queen', 'Glock-18 | Bullet Queen'],
  ['p250_asiimov', 'P250 | Asiimov'],
  ['tec9_fuel_injector', 'Tec-9 | Fuel Injector'],
  ['mp5sd_phosphor', 'MP5-SD | Phosphor'],
  ['awp_wildfire', 'AWP | Wildfire'],
  ['ak_point_disarray', 'AK-47 | Point Disarray'],
  ['m4a1_atomic_alloy', 'M4A1-S | Atomic Alloy'],
  ['gloves_king_snake', '★ Driver Gloves | King Snake'],
  ['gloves_crimson_kimono', '★ Specialist Gloves | Crimson Kimono'],
  ['skeleton_fade', '★ Skeleton Knife | Fade'],
  ['mp9_starlight', 'MP9 | Starlight Protector'],
  ['bizon_judgement', 'PP-Bizon | Judgement of Anubis'],
  ['scar20_bloodsport', 'SCAR-20 | Bloodsport'],
  ['ssg08_dragonfire', 'SSG 08 | Dragonfire'],
  ['r8_fade', 'R8 Revolver | Fade'],
  ['butterfly_tiger', '★ Butterfly Knife | Tiger Tooth'],
  ['ak_jaguar', 'AK-47 | Jaguar'],
  ['m4a4_dragon_king', 'Dragon King'],
  ['awp_corticera', 'AWP | Corticera'],
  ['de_bronze_deco', 'Desert Eagle | Bronze Deco'],
];

const CRATE_TARGETS = [
  ['c_kilowatt', 'Kilowatt Case'],
  ['c_revolution', 'Revolution Case'],
  ['c_bravo', 'Operation Bravo Case'],
  ['c_cobble14', 'ESL One Cologne 2014 Cobblestone Souvenir Package'],
  ['c_weapon1', 'CS:GO Weapon Case'],
  ['c_clutch', 'Clutch Case'],
  ['c_prisma', 'Prisma Case'],
  ['c_danger', 'Danger Zone Case'],
  ['c_spectrum', 'Spectrum Case'],
  ['c_broken_fang', 'Operation Broken Fang Case'],
  ['c_snakebite', 'Snakebite Case'],
  ['c_dreams', 'Dreams & Nightmares Case'],
];

const OUT_DIR = path.resolve('src/assets/cs');
await mkdir(OUT_DIR, { recursive: true });

const jobs = [];
const map = {};
const misses = [];

for (const [key, q] of SKIN_TARGETS) {
  const hit = findSkin(q);
  if (!hit?.image) { misses.push([key, q]); continue; }
  jobs.push({ key, url: hit.image, label: hit.name });
}
for (const [key, q] of CRATE_TARGETS) {
  const hit = findCrate(q);
  if (!hit?.image) { misses.push([key, q]); continue; }
  jobs.push({ key, url: hit.image, label: hit.name });
}

async function download(job) {
  const variants = [`${job.url}/512fx512f`, job.url];
  for (const u of variants) {
    try {
      const res = await fetch(u, { redirect: 'follow' });
      if (!res.ok) continue;
      const ct = res.headers.get('content-type') || '';
      const ext = ct.includes('webp') ? 'webp' : ct.includes('jpeg') || ct.includes('jpg') ? 'jpg' : 'png';
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 200) continue;
      const file = `${job.key}.${ext}`;
      await writeFile(path.join(OUT_DIR, file), buf);
      map[job.key] = { l: `/img/cs/${file}`, r: job.url };
      return { ok: true, ...job, file, kb: Math.round(buf.length / 1024), got: ct };
    } catch (e) {
      // try next
    }
  }
  return { ok: false, ...job };
}

// concurrency pool
const results = [];
const POOL = 6;
let idx = 0;
async function worker() {
  while (idx < jobs.length) {
    const job = jobs[idx++];
    results.push(await download(job));
  }
}
await Promise.all(Array.from({ length: POOL }, worker));

const failed = results.filter((r) => !r.ok);
for (const r of results.filter((r) => r.ok)) {
  console.log(`OK  ${r.key.padEnd(22)} ${String(r.kb).padStart(5)}KB  ${r.label}`);
}
if (misses.length) console.log('MISSES', JSON.stringify(misses, null, 1));
if (failed.length) console.log('DOWNLOAD FAILED', failed.map((f) => f.key));

await mkdir(path.resolve('src/data'), { recursive: true });
const varName = (k) => `IMG_${k}`;
const imports = Object.entries(map)
  .map(([k, v]) => `import ${varName(k)} from '../assets/cs/${path.basename(v.l)}';`)
  .join('\n');
const body = Object.entries(map)
  .map(([k, v]) => `  ${JSON.stringify(k)}: { l: ${varName(k)}, r: ${JSON.stringify(v.r)} },`)
  .join('\n');
const ts = `// AUTO-GENERATED by scripts/fetch-assets.mjs — real CS2 renders from Steam CDN (via ByMykel CSGO-API metadata)
// Local copies are bundled (inlined by vite-plugin-singlefile); r = original Steam CDN direct URL.
/* eslint-disable */
${imports}

export interface CsImageAsset { l: string; r: string }
export const CS_IMAGES: Record<string, CsImageAsset> = {
${body}
};
`;
await writeFile(path.resolve('src/data/csImages.ts'), ts);
console.log(`\nWrote src/data/csImages.ts with ${Object.keys(map).length} bundled assets; dir exists=${existsSync(OUT_DIR)}`);
