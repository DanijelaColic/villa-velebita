#!/usr/bin/env node
/**
 * Jednokratni upload zimskih galerijskih fotografija u gallery-media.
 *
 * Produkcija (main) čita storage_path kao javni URL — zato je canonical
 * originalni WebP. Thumb/large se spremaju uz njega za kasniju optimizaciju.
 *
 * Usage:
 *   node --env-file=.env.local scripts/upload-winter-gallery.mjs --dry-run
 *   node --env-file=.env.local scripts/upload-winter-gallery.mjs --apply
 */

import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const BUCKET = 'gallery-media';
const PREFIX = 'winter-2026';
const SOURCE_DIR =
  '/mnt/c/Users/Korisnik/Downloads/Villa_Velebita_zimske_fotografije/gallery';
const LOG_PATH = path.resolve('scripts/winter-2026-gallery-upload.json');
const CACHE_CONTROL = 'public, max-age=31536000, immutable';
const THUMB_W = 480;
const LARGE_W = 1600;

const ITEMS = [
  {
    file: '01-eksterijer-vila-i-snijeg.webp',
    category_key: 'exterior-entrance',
    sort_order: 1,
    title: 'Vila pod snijegom',
    alt_text: 'Villa Velebita zimi, drvena kuća i snijeg oko ulaza',
  },
  {
    file: '02-eksterijer-vila-iz-zraka.webp',
    category_key: 'exterior-entrance',
    sort_order: 2,
    title: 'Vila iz zraka zimi',
    alt_text: 'Pogled iz zraka na Villu Velebita pod snijegom',
  },
  {
    file: '03-terasa-zimski-pogled.webp',
    category_key: 'first-floor',
    sort_order: 1,
    title: 'Zimski pogled s terase',
    alt_text: 'Terasa Ville Velebita s pogledom na snježnu Liku',
  },
  {
    file: '04-balkon-zimski-pogled.webp',
    category_key: 'attic',
    sort_order: 1,
    title: 'Balkon i zimski pogled',
    alt_text: 'Balkon Ville Velebita s lampicama i pogledom na snježna polja',
  },
  {
    file: '05-ljuljacka-pod-snijegom.webp',
    category_key: 'gazebo',
    sort_order: 1,
    title: 'Ljuljačka pod snijegom',
    alt_text: 'Drvena ljuljačka Villa Velebita pod snijegom',
  },
  {
    file: '06-bozicna-terasa-pod-snijegom.webp',
    category_key: 'gazebo',
    sort_order: 2,
    title: 'Božićna terasa',
    alt_text: 'Natkrivena božićna terasa Ville Velebita pod snijegom',
  },
  {
    file: '07-zimski-krajolik.webp',
    category_key: 'nature',
    sort_order: 1,
    title: 'Zimski krajolik',
    alt_text: 'Snježni krajolik Like s pogleda kod Ville Velebita',
  },
  {
    file: '08-okolica-majerovo-vrilo.webp',
    category_key: 'nature',
    sort_order: 2,
    title: 'Majerovo vrilo zimi',
    alt_text: 'Majerovo vrilo zimi, mlinice uz rijeku Gacku',
  },
  {
    file: '09-okolica-zimski-slap.webp',
    category_key: 'nature',
    sort_order: 3,
    title: 'Zimski slap',
    alt_text: 'Zimski slap u okolici Ville Velebita',
  },
  {
    file: '10-okolica-konji-na-snijegu.webp',
    category_key: 'nature',
    sort_order: 4,
    title: 'Konji na snijegu',
    alt_text: 'Konji na snježnoj livadi u Lici',
  },
];

const args = new Set(process.argv.slice(2));
const apply = args.has('--apply');
const dryRun = !apply;

function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing env ${name}`);
  return value;
}

function pathsFor(file) {
  const base = file.replace(/\.webp$/i, '');
  return {
    canonical: `${PREFIX}/${file}`,
    thumb: `${PREFIX}/${base}-thumb.webp`,
    large: `${PREFIX}/${base}-large.webp`,
  };
}

async function optimize(buffer) {
  const img = sharp(buffer, { failOn: 'none' }).rotate();
  const [thumb, large] = await Promise.all([
    img
      .clone()
      .resize({ width: THUMB_W, withoutEnlargement: true, fit: 'inside' })
      .webp({ quality: 78, effort: 4 })
      .toBuffer(),
    img
      .clone()
      .resize({ width: LARGE_W, withoutEnlargement: true, fit: 'inside' })
      .webp({ quality: 80, effort: 4 })
      .toBuffer(),
  ]);
  return { thumb, large };
}

async function main() {
  const missing = [];
  for (const item of ITEMS) {
    try {
      await fs.access(path.join(SOURCE_DIR, item.file));
    } catch {
      missing.push(item.file);
    }
  }
  if (missing.length) {
    throw new Error(`Nedostaju datoteke: ${missing.join(', ')}`);
  }

  console.log('Mode:', dryRun ? 'DRY-RUN' : 'APPLY');
  console.log('Source:', SOURCE_DIR);
  console.log('Bucket:', BUCKET, 'prefix:', PREFIX);

  if (dryRun) {
    for (const item of ITEMS) {
      const p = pathsFor(item.file);
      console.log(
        `- ${item.file} → ${item.category_key} sort=${item.sort_order}`,
      );
      console.log(`    canonical ${p.canonical}`);
      console.log(`    thumb     ${p.thumb}`);
      console.log(`    large     ${p.large}`);
    }
    console.log('\nRe-run with --apply to upload.');
    return;
  }

  const supabase = createClient(
    requireEnv('NEXT_PUBLIC_SUPABASE_URL'),
    requireEnv('SUPABASE_SERVICE_KEY'),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { data: existing, error: existingError } = await supabase
    .from('gallery_items')
    .select('id, storage_path, title')
    .like('storage_path', `${PREFIX}/%`);

  if (existingError) throw existingError;
  if ((existing ?? []).length > 0) {
    console.error(
      'Abort: winter-2026 zapisi već postoje. Duplikati nisu dopušteni.',
    );
    console.error(JSON.stringify(existing, null, 2));
    process.exit(1);
  }

  const uploaded = [];
  const inserted = [];

  try {
    for (const item of ITEMS) {
      const localPath = path.join(SOURCE_DIR, item.file);
      const buffer = await fs.readFile(localPath);
      const variants = await optimize(buffer);
      const storage = pathsFor(item.file);

      for (const [storagePath, body, contentType] of [
        [storage.canonical, buffer, 'image/webp'],
        [storage.thumb, variants.thumb, 'image/webp'],
        [storage.large, variants.large, 'image/webp'],
      ]) {
        const { error } = await supabase.storage.from(BUCKET).upload(storagePath, body, {
          contentType,
          cacheControl: CACHE_CONTROL,
          upsert: false,
        });
        if (error) {
          throw new Error(`Upload ${storagePath}: ${error.message}`);
        }
        uploaded.push(storagePath);
      }

      const { data: row, error: insertError } = await supabase
        .from('gallery_items')
        .insert({
          storage_path: storage.canonical,
          category_key: item.category_key,
          media_type: 'image',
          alt_text: item.alt_text,
          title: item.title,
          sort_order: item.sort_order,
        })
        .select('*')
        .single();

      if (insertError) {
        throw new Error(`Insert ${item.file}: ${insertError.message}`);
      }

      inserted.push(row);
      console.log(`OK ${item.file} id=${row.id}`);
    }
  } catch (err) {
    console.error('Upload failed, rolling back this run...');
    if (inserted.length) {
      await supabase
        .from('gallery_items')
        .delete()
        .in(
          'id',
          inserted.map((row) => row.id),
        );
    }
    if (uploaded.length) {
      await supabase.storage.from(BUCKET).remove(uploaded);
    }
    throw err;
  }

  const log = {
    created_at: new Date().toISOString(),
    bucket: BUCKET,
    prefix: PREFIX,
    note: 'Rollback: obriši gallery_items po id i Storage objekte iz storage_paths.',
    items: inserted.map((row, index) => ({
      id: row.id,
      file: ITEMS[index].file,
      category_key: row.category_key,
      sort_order: row.sort_order,
      storage_path: row.storage_path,
      storage_paths: Object.values(pathsFor(ITEMS[index].file)),
    })),
  };

  await fs.writeFile(LOG_PATH, `${JSON.stringify(log, null, 2)}\n`);
  console.log('\nWrote rollback log:', LOG_PATH);
  console.log(`Inserted ${inserted.length} gallery items.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
