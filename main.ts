// Salt & Cinder — the hand-in program.
//
// The game is this repository's game/ directory: plain static files a desktop browser
// opens with no build step and no network. This program is the only piece that runs on
// Node: it lays game/ and screenshots/ into the output directory the grader reads, then
// writes dossier.json there with the kit's own library, so the summary a judge sees is
// exactly the one the gate can rebuild from the same bytes.
//
// Two runs write the same bytes: nothing here reads a clock, a seed or the environment
// beyond the output path. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's own limits, copied from the kit's reference/gate.json. */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Names a directory can hold that are never part of the game. */
const SKIP = new Set(['.DS_Store', '.git']);

function empty(path: string): void {
  rmSync(path, { recursive: true, force: true });
  mkdirSync(path, { recursive: true });
}

/**
 * Copy a directory of static files, in name order, directories before their contents.
 * A symlink or special file is reported rather than followed, and the order never depends
 * on the filesystem's own listing order, so the output is the same on every run.
 */
function copyTree(from: string, to: string): number {
  let copied = 0;
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from).sort()) {
    if (SKIP.has(name)) continue;
    const source = join(from, name);
    const target = join(to, name);
    const info = lstatSync(source);
    if (info.isDirectory()) {
      copied += copyTree(source, target);
    } else if (info.isFile()) {
      copyFileSync(source, target);
      copied += 1;
    } else {
      throw new Error(`${relative(repo, source)} is not a plain file or directory`);
    }
  }
  return copied;
}

/** The screenshots in the order the gate reads them: plain files, name order, no dotted names. */
function copyScreenshots(): number {
  const from = join(repo, 'screenshots');
  const to = join(outDir, 'screenshots');
  empty(to);
  if (!existsSync(from)) return 0;
  let copied = 0;
  for (const name of readdirSync(from).sort()) {
    if (name.startsWith('.')) continue;
    const source = join(from, name);
    if (!lstatSync(source).isFile()) continue;
    copyFileSync(source, join(to, name));
    copied += 1;
  }
  return copied;
}

/**
 * Every cap a file in the output breaks, measured the way the gate measures it: the tree
 * of game/ (files and directories together), the screenshots one by one, the page itself.
 * The grader keeps a run's output to itself, so a local run is the only place this reads.
 */
function refusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const gameRoot = join(dir, 'game');
  if (!existsSync(gameRoot)) {
    found.push('game/ is missing from the output');
  } else {
    let entries = 0;
    let bytes = 0;
    let indexBytes = -1;
    const walk = (path: string, depth: number): void => {
      for (const name of readdirSync(path).sort()) {
        const full = join(path, name);
        const info = lstatSync(full);
        entries += 1;
        if (info.isDirectory()) {
          if (depth < 24) walk(full, depth + 1);
        } else if (info.isFile()) {
          bytes += info.size;
          if (depth === 0 && name === 'index.html') indexBytes = info.size;
        } else {
          found.push(`game/ holds ${relative(gameRoot, full)}, which is not a plain file`);
        }
      }
    };
    walk(gameRoot, 0);
    if (entries > caps.game_max_files) found.push(`game/ holds ${entries} entries (cap ${caps.game_max_files})`);
    if (bytes > caps.game_max_bytes) found.push(`game/ holds ${bytes} bytes (cap ${caps.game_max_bytes})`);
    if (indexBytes < 0) found.push('game/index.html is missing');
    else if (indexBytes > 1048576) found.push(`game/index.html is ${indexBytes} bytes (cap 1048576)`);
  }

  const shotsDir = join(dir, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort() : [];
  if (shots.length < 3) found.push(`screenshots/ holds ${shots.length} images (the gate wants 3 or 4)`);
  if (shots.length > (caps.screenshots?.max ?? 4)) found.push(`screenshots/ holds ${shots.length} images (cap 4)`);
  for (const name of shots) {
    const size = lstatSync(join(shotsDir, name)).size;
    const cap = caps.screenshots?.max_bytes ?? 262144;
    if (size > cap) found.push(`screenshots/${name} is ${size} bytes (cap ${cap})`);
    const head = readFileSync(join(shotsDir, name)).subarray(0, 3);
    const png = head[0] === 0x89 && head[1] === 0x50;
    const jpeg = head[0] === 0xff && head[1] === 0xd8;
    if (!png && !jpeg) found.push(`screenshots/${name} is neither PNG nor JPEG`);
  }

  const dossier = join(dir, 'dossier.json');
  if (existsSync(dossier) && lstatSync(dossier).size > 1572864) {
    found.push(`dossier.json is ${lstatSync(dossier).size} bytes (cap 1572864)`);
  }
  return found;
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  const gameFiles = copyTree(join(repo, 'game'), join(outDir, 'game'));
  const shots = copyScreenshots();

  try {
    const dossier = buildDossier(outDir, CAPS);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
    process.stdout.write(
      `main.ts: ${gameFiles} game files and ${shots} screenshots written to ${outDir}; `
        + `dossier.json holds ${dossier.length} characters\n`,
    );
  } catch (error) {
    if (!(error instanceof DossierError)) throw error;
    process.stderr.write(`main.ts: the dossier was refused: ${error.message}\n`);
    for (const line of refusals(outDir, CAPS)) process.stderr.write(`  ${line}\n`);
    process.exitCode = 1;
  }
}

main();
