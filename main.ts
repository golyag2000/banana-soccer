// Banana Soccer — the hand-in program (Node 22, standard library only).
//
// The game lives beside this file as plain static files: game/index.html and the
// ES modules under game/src/, playable offline in desktop Chrome with no network
// request. This program hands it in: it copies game/ and screenshots/ into the
// output directory and writes output/dossier.json, the summary the judge reads,
// using the vendored make.fun library. The library refuses anything over its caps
// (too many screenshots, a screenshot over 256 KiB, a game tree over its limits),
// and this program then says why and exits non-zero instead of writing a dossier.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces: the dossier text cap, at most 4 screenshots of
// at most 256 KiB each, and the game tree's own file, byte and path limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(source: string, target: string): void {
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true });
}

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
  if (existsSync(join(repoRoot, 'screenshots'))) {
    copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
  }
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
  console.log(`main.ts: wrote ${join(outputDir, 'dossier.json')}`);
}

handIn();
