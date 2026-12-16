#!/usr/bin/env node
// Lint du fichier modifié (module 14) : hook PostToolUse de Claude Code, sur Edit|Write|MultiEdit.
// Lance ESLint sur le seul fichier touché s'il finit par .ts ou .tsx, avec la config du projet.
// Sortie 2 = erreurs ESLint (rapport sur stderr, renvoyé à Claude pour correction immédiate),
// 0 = rien à signaler (fichier propre, avertissements seuls, autre extension, fichier absent).
// ESLint qui plante (config cassée, code 2 d'ESLint) : sortie 1, erreur montrée à l'utilisateur
// sans bloquer Claude, car le fichier modifié n'y est pour rien.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';

const LINTED = /\.tsx?$/;
// Chemins calculés depuis CLAUDE_PROJECT_DIR, jamais depuis le dossier courant.
const projectDir = process.env.CLAUDE_PROJECT_DIR;
if (!projectDir) {
  process.stderr.write('lint-file : CLAUDE_PROJECT_DIR absent, lint impossible.\n');
  process.exit(2);
}

let input;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0); // pas de chemin lisible : rien à linter
}

const filePath = input?.tool_input?.file_path;
if (typeof filePath !== 'string' || !LINTED.test(filePath)) process.exit(0);

const abs = isAbsolute(filePath) ? filePath : resolve(projectDir, filePath);
if (!existsSync(abs)) process.exit(0);

const eslintBin = resolve(projectDir, 'node_modules', 'eslint', 'bin', 'eslint.js');
if (!existsSync(eslintBin)) {
  process.stderr.write(`lint-file : ESLint introuvable (${eslintBin}), lint sauté.\n`);
  process.exit(1);
}

// --no-warn-ignored : un fichier ignoré par la config (.next/, hors projet) ne produit rien.
// Chemins réels : si le projet est vu par un lien symbolique (/var → /private/var sous macOS),
// ESLint prendrait le fichier pour un fichier hors projet et l'ignorerait sans rien dire.
const result = spawnSync(process.execPath, [eslintBin, '--no-warn-ignored', realpathSync(abs)], {
  cwd: realpathSync(projectDir),
  encoding: 'utf8',
});

if (result.status === 0) process.exit(0);

const report = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
if (result.status === 1) {
  process.stderr.write(`ESLint signale des erreurs dans ${filePath}, corrige-les maintenant :\n${report}\n`);
  process.exit(2);
}
process.stderr.write(`lint-file : ESLint a échoué (code ${result.status}) :\n${report}\n`);
process.exit(1);
