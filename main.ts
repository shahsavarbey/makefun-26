/**
 * This is SKY HARBOR: Azure Archipelago Air Rally, an original bright island-hopping flight game
 * (you pick one of 8 aircraft and fly 24 ring courses between 12 named islands, in chase and cockpit views
 * over sea, beaches, green hills, towns and runways; thread the glowing target rings, watch altitude,
 * speed, heading, fuel and hull on the HUD, then land on the destination runway for score and stars,
 * with course and aircraft selection, mission-complete and crash screens, sound, keyboard and mouse,
 * drawn in a 1280x720 frame); the game itself is the static files under game/ (game/index.html and its
 * ES modules, loaded offline by a desktop browser); this program copies game/ and screenshots/ from
 * beside itself into the output directory and writes dossier.json there, the summary the judge reads,
 * built with the vendored make.fun library; locally you serve it with `node serve.ts` and open
 * http://localhost:8080; outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output,
 * with the example lines: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts.
 */

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps
} from './vendor/makefun-game.ts';

function copyRecursive(src: string, dest: string): void {
  if (!existsSync(src)) return;
  cpSync(src, dest, { recursive: true });
}

function gatherFilePaths(dir: string, baseDir: string = dir): string[] {
  let results: string[] = [];
  if (!existsSync(dir)) return results;
  const list = readdirSync(dir);
  for (const file of list) {
    const filePath = join(dir, file);
    const stat = lstatSync(filePath);
    if (stat.isDirectory()) {
      results = results.concat(gatherFilePaths(filePath, baseDir));
    } else {
      results.push(filePath.slice(baseDir.length + 1));
    }
  }
  return results;
}

function checkRefusals(outDir: string, caps: DossierCaps): string[] {
  const refusals: string[] = [];
  const gameDir = join(outDir, 'game');
  if (existsSync(gameDir)) {
    const files = gatherFilePaths(gameDir);
    if (files.length > caps.game_max_files) {
      refusals.push(`Game directory exceeds maximum file count: ${files.length} > ${caps.game_max_files}`);
    }
    let totalGameBytes = 0;
    for (const f of files) {
      const fullPath = join(gameDir, f);
      if (Buffer.byteLength(f, 'utf8') > caps.game_path_max_bytes) {
        refusals.push(`Game path too long: ${f}`);
      }
      try {
        const stat = lstatSync(fullPath);
        totalGameBytes += stat.size;
      } catch {}
    }
    if (totalGameBytes > caps.game_max_bytes) {
      refusals.push(`Game directory total bytes exceed limit: ${totalGameBytes} > ${caps.game_max_bytes}`);
    }
  }

  const screenshotsDir = join(outDir, 'screenshots');
  if (existsSync(screenshotsDir)) {
    const screenshots = readdirSync(screenshotsDir);
    if (screenshots.length > caps.screenshots.max) {
      refusals.push(`Too many screenshots: ${screenshots.length} > ${caps.screenshots.max}`);
    }
    for (const s of screenshots) {
      const fullPath = join(screenshotsDir, s);
      try {
        const stat = lstatSync(fullPath);
        if (stat.size > caps.screenshots.max_bytes) {
          refusals.push(`Screenshot exceeds max bytes: ${s} (${stat.size} > ${caps.screenshots.max_bytes})`);
        }
      } catch {}
    }
  }

  return refusals;
}

function main(): void {
  const currentDir = fileURLToPath(new URL('.', import.meta.url));
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

  mkdirSync(out, { recursive: true });

  const gameSrc = join(currentDir, 'game');
  const gameDest = join(out, 'game');
  copyRecursive(gameSrc, gameDest);

  const screenshotsDest = join(out, 'screenshots');
  mkdirSync(screenshotsDest, { recursive: true });
  const screenshotsSrc = join(currentDir, 'screenshots');
  copyRecursive(screenshotsSrc, screenshotsDest);

  // Only text_max_bytes shapes the bytes while the others refuse an entry the scorer would refuse
  // (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
  // or a path under game/ over 1000 bytes)
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000
  };

  try {
    const dossierContent = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossierContent, 'utf8');
  } catch (err) {
    if (err instanceof DossierError) {
      const allRefusals = checkRefusals(out, caps);
      if (allRefusals.length > 0) {
        for (const ref of allRefusals) {
          console.error(ref);
        }
      } else {
        console.error(err.message);
      }
      process.exit(1);
    }
    throw err;
  }
}

main();
