// main.ts — hands Last Light Courier in: copies game/ and screenshots/ beside
// this file into the output directory (MAKEFUN_OUTPUT_DIR, else /output) and
// writes dossier.json with the kit's buildDossier, so the dossier is byte for
// byte what the scorer rebuilds. Deterministic: same repo, same bytes.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

for (const part of ['game', 'screenshots']) {
  const from = join(here, part);
  if (!existsSync(from)) throw new Error(`missing ${part}/ beside main.ts`);
  const to = join(out, part);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(from, to, { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Last Light Courier handed in: dossier.json ${dossier.length} bytes`);
