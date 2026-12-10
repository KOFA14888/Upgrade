// ============================================================================
// CS2 skin catalog + case definitions.
// Images: real Steam CDN renders (bundled local copy + original remote URL in
// CS_IMAGES). Prices are curated reference market prices in USD.
// ============================================================================
import { CS_IMAGES } from './csImages';
import awpManiaCase from '../assets/cases/awp-mania.jpg';
import dragonLoreCase from '../assets/cases/dragon-lore.jpg';
import printstreamCase from '../assets/cases/printstream.jpg';
import type { RarityId, SkinCat, SkinDef, WearId } from '../lib/core';

const asset = (key: string) => CS_IMAGES[key];

function skin(
  id: string,
  key: string,
  weapon: string,
  name: string,
  price: number,
  cat: SkinCat,
  rarity: RarityId,
  wear: WearId = 'FT',
): SkinDef {
  return {
    id,
    key,
    weapon,
    name,
    fullName: `${weapon} | ${name}`,
    price,
    cat,
    rarity,
    wear,
    st: false,
    img: asset(key)?.l ?? '',
  };
}

export const SKINS: SkinDef[] = [
  // ---- Gold / knives / gloves / contraband ----
  skin('butterfly_doppler_ruby', 'butterfly_doppler', '★ Butterfly Knife', 'Doppler · Ruby', 2149, 'Knife', 'rare', 'FN'),
  skin('butterfly_doppler_sapphire', 'butterfly_doppler', '★ Butterfly Knife', 'Doppler · Sapphire', 1980, 'Knife', 'rare', 'FN'),
  skin('karambit_lore', 'karambit_lore', '★ Karambit', 'Lore', 1465, 'Knife', 'rare', 'FT'),
  skin('gloves_pandora', 'gloves_pandora', '★ Sport Gloves', "Pandora's Box", 3390, 'Gloves', 'rare', 'FT'),
  skin('karambit_doppler', 'karambit_doppler', '★ Karambit', 'Doppler', 1389, 'Knife', 'rare', 'FN'),
  skin('butterfly_fade', 'butterfly_fade', '★ Butterfly Knife', 'Fade', 1899, 'Knife', 'rare', 'FN'),
  skin('m9_doppler', 'm9_doppler', '★ M9 Bayonet', 'Doppler', 869, 'Knife', 'rare', 'FN'),
  skin('karambit_fade', 'karambit_fade', '★ Karambit', 'Fade', 1175, 'Knife', 'rare', 'FN'),
  skin('skeleton_fade', 'skeleton_fade', '★ Skeleton Knife', 'Fade', 742, 'Knife', 'rare', 'FN'),
  skin('butterfly_tiger', 'butterfly_tiger', '★ Butterfly Knife', 'Tiger Tooth', 1230, 'Knife', 'rare', 'FN'),
  skin('gloves_king_snake', 'gloves_king_snake', '★ Driver Gloves', 'King Snake', 178, 'Gloves', 'rare', 'MW'),
  skin('gloves_crimson_kimono', 'gloves_crimson_kimono', '★ Specialist Gloves', 'Crimson Kimono', 612, 'Gloves', 'rare', 'FT'),
  skin('m4a4_howl', 'm4a4_howl', 'M4A4', 'Howl', 3149, 'Rifle', 'contraband', 'FN'),

  // ---- Covert / high tier ----
  skin('awp_dragon_lore', 'awp_dragon_lore', 'AWP', 'Dragon Lore', 7999, 'Sniper', 'covert', 'FT'),
  skin('ak_fire_serpent', 'ak_fire_serpent', 'AK-47', 'Fire Serpent', 1649, 'Rifle', 'covert', 'MW'),
  skin('ak_wild_lotus', 'ak_wild_lotus', 'AK-47', 'Wild Lotus', 2890, 'Rifle', 'covert', 'FN'),
  skin('awp_gungnir', 'awp_gungnir', 'AWP', 'Gungnir', 2380, 'Sniper', 'covert', 'FN'),
  skin('awp_medusa', 'awp_medusa', 'AWP', 'Medusa', 1680, 'Sniper', 'covert', 'FN'),
  skin('ak_gold_arabesque', 'ak_gold_arabesque', 'AK-47', 'Gold Arabesque', 1240, 'Rifle', 'covert', 'FN'),
  skin('ak_vulcan', 'ak_vulcan', 'AK-47', 'Vulcan', 520, 'Rifle', 'covert', 'FN'),
  skin('glock_fade', 'glock_fade', 'Glock-18', 'Fade', 415, 'Pistol', 'restricted', 'FN'),
  skin('de_blaze', 'de_blaze', 'Desert Eagle', 'Blaze', 610, 'Pistol', 'restricted', 'FN'),
  skin('awp_fade', 'awp_fade', 'AWP', 'Fade', 640, 'Sniper', 'covert', 'FN'),
  skin('m4a4_poseidon', 'm4a4_poseidon', 'M4A4', 'Poseidon', 335, 'Rifle', 'classified', 'FN'),
  skin('awp_lightning_strike', 'awp_lightning_strike', 'AWP', 'Lightning Strike', 218, 'Sniper', 'covert', 'FN'),
  skin('m4a1s_printstream', 'm4a1s_printstream', 'M4A1-S', 'Printstream', 176, 'Rifle', 'covert', 'FT'),
  skin('ak_asiimov', 'ak_asiimov', 'AK-47', 'Asiimov', 94.5, 'Rifle', 'covert', 'FT'),
  skin('usp_kill_confirmed', 'usp_kill_confirmed', 'USP-S', 'Kill Confirmed', 92, 'Pistol', 'covert', 'MW'),
  skin('de_printstream', 'de_printstream', 'Desert Eagle', 'Printstream', 74, 'Pistol', 'covert', 'FT'),
  skin('usp_printstream', 'usp_printstream', 'USP-S', 'Printstream', 68, 'Pistol', 'covert', 'FT'),
  skin('ak_jaguar', 'ak_jaguar', 'AK-47', 'Jaguar', 58, 'Rifle', 'covert', 'MW'),
  skin('ak_neon_rider', 'ak_neon_rider', 'AK-47', 'Neon Rider', 48, 'Rifle', 'covert', 'FN'),
  skin('m4a1s_hyper_beast', 'm4a1s_hyper_beast', 'M4A1-S', 'Hyper Beast', 42, 'Rifle', 'covert', 'FT'),
  skin('awp_hyper_beast', 'awp_hyper_beast', 'AWP', 'Hyper Beast', 38, 'Sniper', 'covert', 'FT'),
  skin('awp_wildfire', 'awp_wildfire', 'AWP', 'Wildfire', 34, 'Sniper', 'covert', 'FT'),
  skin('m4a4_neo_noir', 'm4a4_neo_noir', 'M4A4', 'Neo-Noir', 32, 'Rifle', 'covert', 'FT'),
  skin('awp_neo_noir', 'awp_neo_noir', 'AWP', 'Neo-Noir', 28.5, 'Sniper', 'covert', 'FT'),
  skin('de_code_red', 'de_code_red', 'Desert Eagle', 'Code Red', 26, 'Pistol', 'covert', 'FT'),
  skin('ak_phantom_disruptor', 'ak_phantom_disruptor', 'AK-47', 'Phantom Disruptor', 27.5, 'Rifle', 'classified', 'FT'),
  skin('usp_neo_noir', 'usp_neo_noir', 'USP-S', 'Neo-Noir', 24, 'Pistol', 'covert', 'FT'),
  skin('glock_bullet_queen', 'glock_bullet_queen', 'Glock-18', 'Bullet Queen', 22, 'Pistol', 'covert', 'FN'),
  skin('ak_point_disarray', 'ak_point_disarray', 'AK-47', 'Point Disarray', 16.8, 'Rifle', 'classified', 'FT'),
  skin('ssg08_dragonfire', 'ssg08_dragonfire', 'SSG 08', 'Dragonfire', 14.5, 'Sniper', 'covert', 'FT'),
  skin('awp_asiimov', 'awp_asiimov', 'AWP', 'Asiimov', 96, 'Sniper', 'covert', 'FT'),
  skin('p90_asiimov', 'p90_asiimov', 'P90', 'Asiimov', 13.5, 'SMG', 'covert', 'FT'),

  // ---- Mid tier ----
  skin('ak_redline', 'ak_redline', 'AK-47', 'Redline', 18.5, 'Rifle', 'classified', 'FT'),
  skin('m4a4_desolate_space', 'm4a4_desolate_space', 'M4A4', 'Desolate Space', 12.4, 'Rifle', 'classified', 'FT'),
  skin('awp_corticera', 'awp_corticera', 'AWP', 'Corticera', 11.2, 'Sniper', 'classified', 'FT'),
  skin('m4a4_dragon_king', 'm4a4_dragon_king', 'M4A4', 'Dragon King', 10.5, 'Rifle', 'classified', 'FN'),
  skin('r8_fade', 'r8_fade', 'R8 Revolver', 'Fade', 9.8, 'Pistol', 'covert', 'FN'),
  skin('tec9_fuel_injector', 'tec9_fuel_injector', 'Tec-9', 'Fuel Injector', 9.6, 'Pistol', 'classified', 'FN'),
  skin('mp5sd_phosphor', 'mp5sd_phosphor', 'MP5-SD', 'Phosphor', 8.9, 'SMG', 'classified', 'FN'),
  skin('m4a1s_basilisk', 'm4a1s_basilisk', 'M4A1-S', 'Basilisk', 8.2, 'Rifle', 'restricted', 'FT'),
  skin('p2000_fire_elemental', 'p2000_fire_elemental', 'P2000', 'Fire Elemental', 7.8, 'Pistol', 'covert', 'FN'),
  skin('p250_asiimov', 'p250_asiimov', 'P250', 'Asiimov', 7.4, 'Pistol', 'classified', 'FT'),
  skin('m4a1_atomic_alloy', 'm4a1_atomic_alloy', 'M4A1-S', 'Atomic Alloy', 12.8, 'Rifle', 'classified', 'FN'),
  skin('mp9_starlight', 'mp9_starlight', 'MP9', 'Starlight Protector', 6.9, 'SMG', 'covert', 'FN'),
  skin('glock_water_elemental', 'glock_water_elemental', 'Glock-18', 'Water Elemental', 5.9, 'Pistol', 'classified', 'FT'),
  skin('scar20_bloodsport', 'scar20_bloodsport', 'SCAR-20', 'Bloodsport', 6.4, 'Heavy', 'classified', 'FT'),
  skin('famas_mecha', 'famas_mecha', 'FAMAS', 'Mecha Industries', 5.6, 'Rifle', 'classified', 'FT'),
  skin('bizon_judgement', 'bizon_judgement', 'PP-Bizon', 'Judgement of Anubis', 4.8, 'SMG', 'covert', 'FN'),
  skin('mac10_neon_rider', 'mac10_neon_rider', 'MAC-10', 'Neon Rider', 4.2, 'SMG', 'covert', 'FN'),
  skin('nova_antique', 'nova_antique', 'Nova', 'Antique', 3.4, 'Heavy', 'classified', 'FN'),
  skin('ak_inheritance', 'ak_inheritance', 'AK-47', 'Inheritance', 44, 'Rifle', 'covert', 'FT'),

  // ---- Budget tier ----
  skin('galil_orange_ddpat', 'galil_orange_ddpat', 'Galil AR', 'Orange DDPAT', 2.3, 'Rifle', 'restricted', 'FT'),
  skin('de_bronze_deco', 'de_bronze_deco', 'Desert Eagle', 'Bronze Deco', 1.1, 'Pistol', 'milspec', 'FT'),
  skin('five7_candy_apple', 'five7_candy_apple', 'Five-SeveN', 'Candy Apple', 0.95, 'Pistol', 'industrial', 'FN'),
  skin('usp_forest_leaves', 'usp_forest_leaves', 'USP-S', 'Forest Leaves', 0.55, 'Pistol', 'industrial', 'FT'),
  skin('ak_safari_mesh', 'ak_safari_mesh', 'AK-47', 'Safari Mesh', 0.58, 'Rifle', 'industrial', 'FT'),
  skin('glock_sand_dune', 'glock_sand_dune', 'Glock-18', 'Sand Dune', 0.42, 'Pistol', 'industrial', 'FT'),
  skin('p250_sand_dune', 'p250_sand_dune', 'P250', 'Sand Dune', 0.32, 'Pistol', 'consumer', 'FT'),
];

// The ZIP ships a curated starter set. Expand it into a large playable catalog
// by including the standard wear and finish editions for every bundled skin.
// These are simulator catalog entries, not live market listings; they reuse the
// closest bundled render and keep prices as illustrative game values.
const STARTER_SKINS = [...SKINS];
const WEAR_VARIANTS: Array<{ id: WearId; title: string; factor: number }> = [
  { id: 'FN', title: 'Factory New', factor: 1.12 },
  { id: 'MW', title: 'Minimal Wear', factor: 1.04 },
  { id: 'FT', title: 'Field-Tested', factor: 1 },
  { id: 'WW', title: 'Well-Worn', factor: 0.93 },
  { id: 'BS', title: 'Battle-Scarred', factor: 0.86 },
];
const FINISH_VARIANTS = [
  { id: 'standard', label: '', multiplier: 1, st: false },
  { id: 'stattrak', label: 'StatTrak™ ', multiplier: 1.22, st: true },
  { id: 'souvenir', label: 'Souvenir ', multiplier: 1.16, st: false },
] as const;

for (const base of STARTER_SKINS) {
  // Souvenir editions are weapon-only; gloves do not have StatTrak editions.
  const editions = base.cat === 'Gloves'
    ? FINISH_VARIANTS.slice(0, 1)
    : base.cat === 'Knife'
      ? FINISH_VARIANTS.slice(0, 2)
      : FINISH_VARIANTS;
  for (const variant of editions) {
    for (const wear of WEAR_VARIANTS) {
      const id = `${base.id}_${variant.id}_${wear.id.toLowerCase()}`;
      if (SKINS.some((entry) => entry.id === id)) continue;
      const name = `${variant.label}${base.name}`;
      SKINS.push({
        ...base,
        id,
        name,
        fullName: `${base.weapon} | ${name}`,
        price: Math.max(0.03, Math.round(base.price * variant.multiplier * wear.factor * 100) / 100),
        wear: wear.id,
        st: variant.st,
      });
    }
  }
}

export const SKIN_MAP: Record<string, SkinDef> = Object.fromEntries(SKINS.map((s) => [s.id, s]));

export function getSkin(id: string): SkinDef {
  return SKIN_MAP[id] ?? SKINS[SKINS.length - 1];
}

export function skinRemote(id: string): string | undefined {
  const def = SKIN_MAP[id];
  return def ? CS_IMAGES[def.key]?.r : undefined;
}

// ---------------------------------------------------------------------------
// Cases
// ---------------------------------------------------------------------------
export type CaseGroup = 'budget' | 'rifle' | 'sniper' | 'knife' | 'premium';

export interface CaseItem {
  skinId: string;
  w: number; // relative weight
}

export interface CaseDef {
  id: string;
  name: string;
  price: number;
  img: string;
  remote?: string;
  group: CaseGroup;
  tag?: string;
  blurb: string;
  accent: string;
  items: CaseItem[];
}

const cImg = (key: string) => asset(key)?.l ?? '';
const cRemote = (key: string) => asset(key)?.r;

export const CASES: CaseDef[] = [
  {
    id: 'eco',
    name: 'Eco Round',
    price: 1.5,
    img: printstreamCase,
    group: 'budget',
    tag: 'STARTER',
    blurb: 'Cheap entry fragging. Real CS2 skins from $0.32.',
    accent: '#10B981',
    items: [
      { skinId: 'p250_sand_dune', w: 30 },
      { skinId: 'ak_safari_mesh', w: 24 },
      { skinId: 'glock_sand_dune', w: 18 },
      { skinId: 'usp_forest_leaves', w: 14 },
      { skinId: 'five7_candy_apple', w: 9 },
      { skinId: 'nova_antique', w: 7 },
      { skinId: 'galil_orange_ddpat', w: 5 },
      { skinId: 'mac10_neon_rider', w: 2.2 },
      { skinId: 'mp9_starlight', w: 1.1 },
      { skinId: 'p90_asiimov', w: 0.55 },
      { skinId: 'ak_redline', w: 0.32 },
      { skinId: 'glock_fade', w: 0.06 },
      { skinId: 'skeleton_fade', w: 0.02 },
    ],
  },
  {
    id: 'kilowatt',
    name: 'Kilowatt Case',
    price: 9.2,
    img: cImg('c_kilowatt'),
    remote: cRemote('c_kilowatt'),
    group: 'rifle',
    tag: 'POPULAR',
    blurb: 'The newest heat: Inheritance, Starlight Protector and rare knives.',
    accent: '#34D399',
    items: [
      { skinId: 'mp9_starlight', w: 14 },
      { skinId: 'bizon_judgement', w: 12 },
      { skinId: 'mac10_neon_rider', w: 11 },
      { skinId: 'r8_fade', w: 9 },
      { skinId: 'm4a1_atomic_alloy', w: 8 },
      { skinId: 'tec9_fuel_injector', w: 8 },
      { skinId: 'ak_phantom_disruptor', w: 7 },
      { skinId: 'ak_point_disarray', w: 6 },
      { skinId: 'usp_neo_noir', w: 5 },
      { skinId: 'awp_neo_noir', w: 3 },
      { skinId: 'ak_neon_rider', w: 2.2 },
      { skinId: 'm4a1s_hyper_beast', w: 1.6 },
      { skinId: 'ak_inheritance', w: 1.1 },
      { skinId: 'butterfly_tiger', w: 0.08 },
    ],
  },
  {
    id: 'revolution',
    name: 'Revolution Case',
    price: 7.8,
    img: cImg('c_revolution'),
    remote: cRemote('c_revolution'),
    group: 'rifle',
    tag: 'HOT',
    blurb: 'Revolutionary paints: Neo-Noir, Bullet Queen and Vulcan chase.',
    accent: '#F43F5E',
    items: [
      { skinId: 'glock_water_elemental', w: 14 },
      { skinId: 'mp5sd_phosphor', w: 13 },
      { skinId: 'scar20_bloodsport', w: 12 },
      { skinId: 'm4a4_dragon_king', w: 11 },
      { skinId: 'p250_asiimov', w: 10 },
      { skinId: 'ak_redline', w: 8 },
      { skinId: 'm4a4_desolate_space', w: 8 },
      { skinId: 'ak_phantom_disruptor', w: 7 },
      { skinId: 'glock_bullet_queen', w: 5 },
      { skinId: 'de_code_red', w: 4 },
      { skinId: 'm4a4_neo_noir', w: 3 },
      { skinId: 'awp_neo_noir', w: 2.2 },
      { skinId: 'ak_jaguar', w: 1.4 },
      { skinId: 'ak_inheritance', w: 1.0 },
      { skinId: 'ak_vulcan', w: 0.18 },
    ],
  },
  {
    id: 'awpmania',
    name: 'AWP Mania',
    price: 15,
    img: awpManiaCase,
    group: 'sniper',
    tag: 'AWP ONLY',
    blurb: 'Every pull is a big green stick. Dragon Lore chase inside.',
    accent: '#22D3EE',
    items: [
      { skinId: 'ssg08_dragonfire', w: 16 },
      { skinId: 'scar20_bloodsport', w: 14 },
      { skinId: 'awp_corticera', w: 13 },
      { skinId: 'awp_wildfire', w: 11 },
      { skinId: 'awp_neo_noir', w: 9 },
      { skinId: 'awp_hyper_beast', w: 8 },
      { skinId: 'awp_asiimov', w: 6 },
      { skinId: 'awp_fade', w: 2.6 },
      { skinId: 'awp_lightning_strike', w: 2.2 },
      { skinId: 'awp_medusa', w: 0.5 },
      { skinId: 'awp_gungnir', w: 0.22 },
      { skinId: 'awp_dragon_lore', w: 0.07 },
    ],
  },
  {
    id: 'knifeonly',
    name: 'Knife Only',
    price: 120,
    img: awpManiaCase,
    group: 'knife',
    tag: '100% GOLD',
    blurb: 'No filler. Every single drop is a knife or gloves.',
    accent: '#E4AE39',
    items: [
      { skinId: 'skeleton_fade', w: 22 },
      { skinId: 'gloves_king_snake', w: 18 },
      { skinId: 'm9_doppler', w: 16 },
      { skinId: 'karambit_fade', w: 12 },
      { skinId: 'butterfly_tiger', w: 10 },
      { skinId: 'gloves_crimson_kimono', w: 9 },
      { skinId: 'karambit_doppler', w: 7 },
      { skinId: 'karambit_lore', w: 5 },
      { skinId: 'butterfly_fade', w: 3.6 },
      { skinId: 'butterfly_doppler_sapphire', w: 2.4 },
      { skinId: 'butterfly_doppler_ruby', w: 1.9 },
      { skinId: 'gloves_pandora', w: 1.0 },
    ],
  },
  {
    id: 'dragon',
    name: 'Dragon Lore Souvenir Vault',
    price: 500,
    img: dragonLoreCase,
    group: 'premium',
    tag: 'WHALE',
    blurb: 'The vault of legends: Dragon Lore, Howl, Pandora’s Box and Rubies.',
    accent: '#F59E0B',
    items: [
      { skinId: 'm4a1s_printstream', w: 18 },
      { skinId: 'glock_fade', w: 14 },
      { skinId: 'skeleton_fade', w: 14 },
      { skinId: 'ak_vulcan', w: 16 },
      { skinId: 'm9_doppler', w: 12 },
      { skinId: 'de_blaze', w: 12 },
      { skinId: 'awp_fade', w: 10 },
      { skinId: 'm4a4_poseidon', w: 12 },
      { skinId: 'ak_gold_arabesque', w: 9 },
      { skinId: 'ak_fire_serpent', w: 8 },
      { skinId: 'awp_medusa', w: 6 },
      { skinId: 'm4a4_howl', w: 5 },
      { skinId: 'awp_gungnir', w: 4.5 },
      { skinId: 'ak_wild_lotus', w: 4 },
      { skinId: 'karambit_lore', w: 7 },
      { skinId: 'butterfly_fade', w: 6 },
      { skinId: 'butterfly_doppler_sapphire', w: 3.8 },
      { skinId: 'butterfly_doppler_ruby', w: 3.4 },
      { skinId: 'awp_dragon_lore', w: 2.2 },
      { skinId: 'gloves_pandora', w: 2.0 },
    ],
  },
  {
    id: 'pistols',
    name: 'Sidearm Elite',
    price: 3.6,
    img: cImg('c_weapon1'),
    remote: cRemote('c_weapon1'),
    group: 'budget',
    tag: 'PISTOLS',
    blurb: 'Pistol-only heat, from Sand Dune to Blaze.',
    accent: '#5E98D9',
    items: [
      { skinId: 'p250_sand_dune', w: 22 },
      { skinId: 'glock_sand_dune', w: 18 },
      { skinId: 'usp_forest_leaves', w: 16 },
      { skinId: 'five7_candy_apple', w: 14 },
      { skinId: 'de_bronze_deco', w: 12 },
      { skinId: 'p250_asiimov', w: 6 },
      { skinId: 'tec9_fuel_injector', w: 5 },
      { skinId: 'r8_fade', w: 3.4 },
      { skinId: 'usp_neo_noir', w: 2.2 },
      { skinId: 'de_code_red', w: 1.2 },
      { skinId: 'glock_bullet_queen', w: 0.9 },
      { skinId: 'usp_printstream', w: 0.5 },
      { skinId: 'de_printstream', w: 0.34 },
      { skinId: 'glock_fade', w: 0.16 },
      { skinId: 'de_blaze', w: 0.07 },
    ],
  },
  {
    id: 'dreams',
    name: 'Dreams & Nightmares',
    price: 6.9,
    img: cImg('c_dreams'),
    remote: cRemote('c_dreams'),
    group: 'budget',
    tag: 'COLORFUL',
    blurb: 'Trippy neon finishes and loud bangers.',
    accent: '#D32CE6',
    items: [
      { skinId: 'mac10_neon_rider', w: 16 },
      { skinId: 'bizon_judgement', w: 14 },
      { skinId: 'mp9_starlight', w: 12 },
      { skinId: 'p90_asiimov', w: 10 },
      { skinId: 'mp5sd_phosphor', w: 9 },
      { skinId: 'glock_water_elemental', w: 9 },
      { skinId: 'm4a4_desolate_space', w: 7 },
      { skinId: 'ak_phantom_disruptor', w: 6 },
      { skinId: 'glock_bullet_queen', w: 4 },
      { skinId: 'usp_neo_noir', w: 3.4 },
      { skinId: 'm4a4_neo_noir', w: 2.2 },
      { skinId: 'ak_neon_rider', w: 1.4 },
      { skinId: 'awp_hyper_beast', w: 1.1 },
      { skinId: 'm4a1s_hyper_beast', w: 0.9 },
      { skinId: 'de_printstream', w: 0.5 },
    ],
  },
  {
    id: 'danger',
    name: 'Danger Zone',
    price: 5.4,
    img: cImg('c_danger'),
    remote: cRemote('c_danger'),
    group: 'budget',
    tag: 'VALUE',
    blurb: 'Battle royale budget box with serious mid-tier drops.',
    accent: '#F97316',
    items: [
      { skinId: 'nova_antique', w: 16 },
      { skinId: 'scar20_bloodsport', w: 14 },
      { skinId: 'p2000_fire_elemental', w: 13 },
      { skinId: 'galil_orange_ddpat', w: 12 },
      { skinId: 'famas_mecha', w: 11 },
      { skinId: 'm4a1s_basilisk', w: 9 },
      { skinId: 'ssg08_dragonfire', w: 7 },
      { skinId: 'awp_corticera', w: 6 },
      { skinId: 'm4a1_atomic_alloy', w: 5 },
      { skinId: 'm4a4_dragon_king', w: 2.5 },
      { skinId: 'ak_point_disarray', w: 3.4 },
      { skinId: 'ak_jaguar', w: 1.6 },
      { skinId: 'awp_wildfire', w: 1.2 },
      { skinId: 'ak_redline', w: 1.0 },
    ],
  },
  {
    id: 'spectrum',
    name: 'Spectrum Case',
    price: 6.6,
    img: cImg('c_spectrum'),
    remote: cRemote('c_spectrum'),
    group: 'rifle',
    blurb: 'Chromatic finishes and a shot at Fade knives.',
    accent: '#8B5CF6',
    items: [
      { skinId: 'p2000_fire_elemental', w: 14 },
      { skinId: 'nova_antique', w: 12 },
      { skinId: 'bizon_judgement', w: 12 },
      { skinId: 'm4a1s_basilisk', w: 11 },
      { skinId: 'famas_mecha', w: 10 },
      { skinId: 'm4a1_atomic_alloy', w: 9 },
      { skinId: 'awp_corticera', w: 8 },
      { skinId: 'ak_point_disarray', w: 7 },
      { skinId: 'glock_bullet_queen', w: 3 },
      { skinId: 'ak_neon_rider', w: 4 },
      { skinId: 'usp_neo_noir', w: 4 },
      { skinId: 'de_code_red', w: 2 },
      { skinId: 'awp_hyper_beast', w: 2.4 },
      { skinId: 'm4a1s_hyper_beast', w: 1.6 },
      { skinId: 'skeleton_fade', w: 0.06 },
    ],
  },
  {
    id: 'brokenfang',
    name: 'Operation Broken Fang',
    price: 11.5,
    img: cImg('c_broken_fang'),
    remote: cRemote('c_broken_fang'),
    group: 'rifle',
    tag: 'PRINTSTREAM',
    blurb: 'Home of the legendary M4A1-S Printstream.',
    accent: '#E2E8F0',
    items: [
      { skinId: 'm4a1s_basilisk', w: 12 },
      { skinId: 'glock_water_elemental', w: 11 },
      { skinId: 'tec9_fuel_injector', w: 10 },
      { skinId: 'mp5sd_phosphor', w: 10 },
      { skinId: 'm4a4_dragon_king', w: 9 },
      { skinId: 'ak_point_disarray', w: 8 },
      { skinId: 'usp_neo_noir', w: 7 },
      { skinId: 'de_code_red', w: 5 },
      { skinId: 'm4a4_neo_noir', w: 4.5 },
      { skinId: 'awp_wildfire', w: 3.4 },
      { skinId: 'glock_bullet_queen', w: 3 },
      { skinId: 'ak_neon_rider', w: 2.4 },
      { skinId: 'm4a1s_hyper_beast', w: 1.8 },
      { skinId: 'usp_printstream', w: 1.1 },
      { skinId: 'de_printstream', w: 0.9 },
      { skinId: 'm4a1s_printstream', w: 0.55 },
      { skinId: 'gloves_king_snake', w: 0.12 },
    ],
  },
  {
    id: 'bravo',
    name: 'Operation Bravo Case',
    price: 14.9,
    img: cImg('c_bravo'),
    remote: cRemote('c_bravo'),
    group: 'rifle',
    tag: 'CLASSIC',
    blurb: 'The 2013 icon. Hunt the AK-47 Fire Serpent.',
    accent: '#F59E0B',
    items: [
      { skinId: 'ak_safari_mesh', w: 16 },
      { skinId: 'p250_sand_dune', w: 12 },
      { skinId: 'five7_candy_apple', w: 12 },
      { skinId: 'usp_forest_leaves', w: 10 },
      { skinId: 'galil_orange_ddpat', w: 9 },
      { skinId: 'nova_antique', w: 8 },
      { skinId: 'ak_redline', w: 7 },
      { skinId: 'm4a4_desolate_space', w: 6 },
      { skinId: 'ak_jaguar', w: 5 },
      { skinId: 'awp_lightning_strike', w: 2.2 },
      { skinId: 'm4a4_poseidon', w: 1.4 },
      { skinId: 'de_blaze', w: 0.9 },
      { skinId: 'glock_fade', w: 0.7 },
      { skinId: 'ak_vulcan', w: 0.5 },
      { skinId: 'ak_fire_serpent', w: 0.16 },
    ],
  },
  {
    id: 'printstream',
    name: 'Printstream Vault',
    price: 24,
    img: printstreamCase,
    group: 'rifle',
    tag: 'CLEAN',
    blurb: 'Monochrome luxury. Printstreams, Neo-Noirs and gold.',
    accent: '#CBD5E1',
    items: [
      { skinId: 'p250_asiimov', w: 12 },
      { skinId: 'm4a1_atomic_alloy', w: 11 },
      { skinId: 'usp_neo_noir', w: 10 },
      { skinId: 'de_code_red', w: 9 },
      { skinId: 'glock_bullet_queen', w: 8 },
      { skinId: 'ak_phantom_disruptor', w: 7 },
      { skinId: 'm4a4_neo_noir', w: 6 },
      { skinId: 'ak_neon_rider', w: 5 },
      { skinId: 'awp_neo_noir', w: 4 },
      { skinId: 'usp_printstream', w: 3.2 },
      { skinId: 'de_printstream', w: 2.6 },
      { skinId: 'm4a1s_printstream', w: 1.7 },
      { skinId: 'ak_vulcan', w: 0.5 },
      { skinId: 'ak_asiimov', w: 0.4 },
      { skinId: 'gloves_crimson_kimono', w: 0.12 },
    ],
  },
  {
    id: 'knifeclub',
    name: 'Knife & Glove Club',
    price: 42,
    img: cImg('c_clutch'),
    remote: cRemote('c_clutch'),
    group: 'knife',
    tag: 'GOLD + RED',
    blurb: 'Clutch-case energy: gloves, knives and coverts.',
    accent: '#E4AE39',
    items: [
      { skinId: 'm4a1s_printstream', w: 9 },
      { skinId: 'ak_vulcan', w: 8 },
      { skinId: 'glock_fade', w: 8 },
      { skinId: 'de_blaze', w: 7 },
      { skinId: 'awp_fade', w: 5 },
      { skinId: 'gloves_king_snake', w: 10 },
      { skinId: 'skeleton_fade', w: 7 },
      { skinId: 'm9_doppler', w: 5.5 },
      { skinId: 'karambit_fade', w: 4 },
      { skinId: 'butterfly_tiger', w: 3.4 },
      { skinId: 'karambit_doppler', w: 2.6 },
      { skinId: 'gloves_crimson_kimono', w: 2.4 },
      { skinId: 'karambit_lore', w: 1.8 },
      { skinId: 'butterfly_fade', w: 1.3 },
      { skinId: 'butterfly_doppler_sapphire', w: 0.9 },
      { skinId: 'butterfly_doppler_ruby', w: 0.7 },
      { skinId: 'gloves_pandora', w: 0.35 },
    ],
  },
  {
    id: 'cobble',
    name: 'Cobblestone Souvenir',
    price: 88,
    img: cImg('c_cobble14'),
    remote: cRemote('c_cobble14'),
    group: 'premium',
    tag: 'SOUVENIR',
    blurb: 'Historic Cobblestone package — home of the Dragon Lore AWP.',
    accent: '#A3A380',
    items: [
      { skinId: 'de_bronze_deco', w: 20 },
      { skinId: 'galil_orange_ddpat', w: 14 },
      { skinId: 'nova_antique', w: 12 },
      { skinId: 'm4a4_dragon_king', w: 9 },
      { skinId: 'awp_corticera', w: 8 },
      { skinId: 'ak_point_disarray', w: 7 },
      { skinId: 'm4a1_atomic_alloy', w: 6 },
      { skinId: 'ak_redline', w: 6 },
      { skinId: 'm4a4_poseidon', w: 3.4 },
      { skinId: 'ak_gold_arabesque', w: 1.6 },
      { skinId: 'de_blaze', w: 1.2 },
      { skinId: 'awp_lightning_strike', w: 1.0 },
      { skinId: 'awp_dragon_lore', w: 0.35 },
    ],
  },
];

// Add a broad set of themed case pools without duplicating hand-maintained data.
// Every generated case has a stable ID, a unique title and only valid catalog IDs.
const GENERATED_CASE_COUNT = 120;
const CASE_GROUPS: CaseGroup[] = ['budget', 'rifle', 'sniper', 'knife', 'premium'];
const generatedCases: CaseDef[] = Array.from({ length: GENERATED_CASE_COUNT }, (_, index) => {
  const source = CASES[index % CASES.length];
  const group = CASE_GROUPS[index % CASE_GROUPS.length];
  const start = (index * 11) % STARTER_SKINS.length;
  const items = Array.from({ length: 16 }, (_, offset) => {
    const skin = STARTER_SKINS[(start + offset * 7) % STARTER_SKINS.length];
    return { skinId: skin.id, w: Math.max(0.25, 20 - offset * 1.12) };
  });
  return {
    id: `collection-${String(index + 1).padStart(3, '0')}`,
    name: `${['Neon', 'Shadow', 'Inferno', 'Frost', 'Vanguard'][index % 5]} Collection ${String(index + 1).padStart(3, '0')}`,
    price: Math.round((2.5 + (index % 24) * 2.35) * 100) / 100,
    img: source.img || printstreamCase,
    remote: source.remote,
    group,
    tag: ['NEW DROP', 'COLLECTION', 'LIMITED'][index % 3],
    blurb: `A rotating ${group} collection with 16 possible simulator drops.`,
    accent: ['#34D399', '#60A5FA', '#F97316', '#A78BFA', '#FBBF24'][index % 5],
    items,
  };
});
CASES.push(...generatedCases);

export const CASE_MAP: Record<string, CaseDef> = Object.fromEntries(CASES.map((c) => [c.id, c]));

export function getCase(id: string): CaseDef {
  return CASE_MAP[id] ?? CASES[0];
}

// Free daily case pool
export const DAILY_ITEMS: CaseItem[] = [
  { skinId: 'p250_sand_dune', w: 22 },
  { skinId: 'glock_sand_dune', w: 16 },
  { skinId: 'usp_forest_leaves', w: 14 },
  { skinId: 'five7_candy_apple', w: 12 },
  { skinId: 'de_bronze_deco', w: 10 },
  { skinId: 'galil_orange_ddpat', w: 8 },
  { skinId: 'mac10_neon_rider', w: 6 },
  { skinId: 'mp9_starlight', w: 4 },
  { skinId: 'nova_antique', w: 3.4 },
  { skinId: 'famas_mecha', w: 2.6 },
  { skinId: 'p2000_fire_elemental', w: 2 },
  { skinId: 'bizon_judgement', w: 1.8 },
  { skinId: 'r8_fade', w: 1.2 },
  { skinId: 'm4a1s_basilisk', w: 1.0 },
  { skinId: 'glock_water_elemental', w: 1.2 },
  { skinId: 'tec9_fuel_injector', w: 0.8 },
  { skinId: 'ak_redline', w: 0.5 },
  { skinId: 'usp_neo_noir', w: 0.25 },
  { skinId: 'ak_neon_rider', w: 0.12 },
  { skinId: 'gloves_king_snake', w: 0.05 },
];

export const PROMO_CODES: Record<string, { amount: number; label: string }> = {
  CS2FREE: { amount: 50, label: 'CS2 Free Promo' },
  UPGRADE25: { amount: 25, label: 'Upgrade Bonus' },
  WELCOME10: { amount: 10, label: 'Welcome Bonus' },
};
