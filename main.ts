import { cpSync, existsSync, mkdirSync, writeFileSync, lstatSync, readdirSync, openSync, readSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps: DossierCaps = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 };

function dossierRefusals(dir: string, root: string, caps: DossierCaps): string[] {
  const lines: string[] = [];
  let count = 0, bytes = 0;
  const walk = (at: string, rel: string): void => {
    let names: string[];
    try { names = readdirSync(at); } catch { return; }
    for (const name of names) {
      const path = join(at, name), key = rel ? join(rel, name) : name;
      count++;
      if (Buffer.byteLength(key, 'utf8') > caps.game_path_max_bytes) lines.push('Game path is too long: ' + key);
      let st;
      try { st = lstatSync(path); } catch { lines.push('Game entry cannot be inspected: ' + key); continue; }
      if (st.isSymbolicLink()) lines.push('Game contains a symbolic link: ' + key);
      else if (st.isDirectory()) walk(path, key);
      else if (st.isFile()) bytes += st.size;
      else lines.push('Game contains a special file: ' + key);
    }
  };
  let game;
  try { game = lstatSync(root); } catch { /* missing game */ }
  if (!game || !game.isDirectory()) lines.push('Game directory is missing or is not a directory.');
  else walk(root, '');
  if (count > caps.game_max_files) lines.push('Game has ' + count + ' entries; maximum is ' + caps.game_max_files + '.');
  if (bytes > caps.game_max_bytes) lines.push('Game has ' + bytes + ' bytes; maximum is ' + caps.game_max_bytes + '.');
  try {
    const st = lstatSync(join(root, 'index.html'));
    if (!st.isFile() || st.isSymbolicLink()) lines.push('game/index.html is not a regular file.');
    else if (st.size > INDEX_HTML_MAX_BYTES) lines.push('game/index.html is ' + st.size + ' bytes; maximum is ' + INDEX_HTML_MAX_BYTES + '.');
  } catch { lines.push('game/index.html is missing.'); }
  const shots = join(dir, 'screenshots');
  if (!existsSync(shots)) lines.push('Screenshots directory is missing.');
  else {
    let names: string[] = [];
    try { names = readdirSync(shots); } catch { lines.push('Screenshots directory cannot be read.'); }
    let images = 0;
    for (const name of names) {
      const path = join(shots, name);
      let st;
      try { st = lstatSync(path); } catch { lines.push('Screenshot cannot be inspected: ' + name); continue; }
      if (!st.isFile() || st.isSymbolicLink()) { lines.push('Screenshot is not a regular file: ' + name); continue; }
      images++;
      if (!new RegExp('^[A-Za-z0-9][A-Za-z0-9._-]{0,123}[.](png|jpe?g)$', 'i').test(name)) lines.push('Screenshot name is invalid: ' + name);
      if (st.size > caps.screenshots.max_bytes) lines.push('Screenshot is too large: ' + name + ' (' + st.size + ' bytes).');
      const fd = openSync(path, 'r'), head = Buffer.alloc(8);
      let got = 0;
      try { got = readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      const png = got >= 8 && head.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      const jpeg = got >= 3 && head[0] === 255 && head[1] === 216 && head[2] === 255;
      if (!png && !jpeg) lines.push('Screenshot is not PNG or JPEG data: ' + name);
    }
    if (images === 0) lines.push('Screenshots directory contains no images.');
    const maximum = Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES);
    if (images > maximum) lines.push('Screenshots contain ' + images + ' images; maximum is ' + maximum + '.');
  }
  if (caps.text_max_bytes > DOSSIER_MAX_BYTES) lines.push('Text limit exceeds library maximum ' + DOSSIER_MAX_BYTES + '.');
  if (caps.game_path_max_bytes > GAME_PATH_MAX_BYTES) lines.push('Game path limit exceeds library maximum ' + GAME_PATH_MAX_BYTES + '.');
  return lines;
}
function refusalReport(dir: string, root: string, caps: DossierCaps, err: DossierError): string {
  return [err.message, ...dossierRefusals(dir, root, caps)].join(String.fromCharCode(10));
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
const screenshotSource = join(here, 'screenshots'), screenshotOut = join(out, 'screenshots');
mkdirSync(screenshotOut, { recursive: true });
if (existsSync(screenshotSource)) cpSync(screenshotSource, screenshotOut, { recursive: true });
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Copied game/, screenshots/, and dossier.json.');
} catch (err) {
  if (err instanceof DossierError) {
    console.error(refusalReport(out, join(out, 'game'), caps, err));
    process.exitCode = 1;
  } else throw err;
}

