// Sunpatch Garden — main.ts
// The hand-in program (Node 22, standard library only). It copies this
// repository's game/ and screenshots/ into the output directory and writes
// /output/dossier.json with the vendored make.fun library, which is what
// the judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps the scorer enforces (see the kit's RULES.txt): the dossier text
// cap, at most 4 screenshots of 256 KiB each, and the game/ tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree() {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
}

// A short, plain-English list of what is wrong with the entry directory,
// used only when buildDossier refuses, so a local run shows every problem
// at once instead of the first one the library stops at.
function findProblems(): string[] {
  const problems: string[] = [];
  const gameDir = join(outDir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing');
  }
  let files = 0;
  let bytes = 0;
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) {
        files += 1;
        bytes += lstatSync(path).size;
      } else {
        problems.push(`game/${path.slice(gameDir.length + 1)} is not a plain file`);
      }
    }
  };
  if (existsSync(gameDir)) walk(gameDir);
  if (files > 993) problems.push(`game/ holds ${files} files (max 993)`);
  if (bytes > 50331648) problems.push(`game/ totals ${bytes} bytes (max 48 MiB)`);

  const shotsDir = join(outDir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > 4) {
      problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    }
    for (const name of shots) {
      const path = join(shotsDir, name);
      const size = lstatSync(path).size;
      if (size > 262144) problems.push(`screenshots/${name} is ${size} bytes (max 256 KiB)`);
      const head = readFileSync(path).subarray(0, 8);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

copyTree();
try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log(`Sunpatch Garden handed in: game/ + screenshots/ + dossier.json in ${outDir}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const problems = findProblems();
  console.error('main.ts: no dossier.json written — buildDossier refused this entry:');
  for (const p of problems) console.error(`  - ${p}`);
  console.error(`  (buildDossier stopped at: ${err.message})`);
  process.exitCode = 1;
}
