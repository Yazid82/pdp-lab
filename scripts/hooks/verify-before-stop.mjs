#!/usr/bin/env node
// Vérification avant l'arrêt (module 14) : hook Stop de Claude Code, actif seulement pendant
// l'implémentation (`.claude/phase-impl` présent ; sinon sortie 0 sans rien lancer).
// Lance `npm run typecheck` puis, s'il passe, `npm test` (tests unitaires vitest). Ni build ni e2e :
// le hook tourne à chaque fin de tour et doit rester rapide (quelques secondes).
// Sortie 2 = échec (fin du rapport sur stderr, renvoyée à Claude qui doit continuer), 0 = tout passe.
// Si `stop_hook_active` vaut vrai, Claude continue déjà à cause de ce hook : sortie 0 immédiate,
// sinon un échec qu'il ne sait pas corriger le ferait tourner sans fin.
// Erreurs : entrée illisible → avertissement et sortie 0 ; CLAUDE_PROJECT_DIR absent, projet
// introuvable, npm introuvable → sortie 2 avec un message clair. Les chemins viennent de
// CLAUDE_PROJECT_DIR.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const LOCK = 'phase-impl';
const TAIL_LINES = 40;

class HookError extends Error {}

function fail(message) {
  process.stderr.write(`Avant de t'arrêter : ${message}\n`);
  process.exit(2);
}

function tail(text) {
  const lines = text.trimEnd().split('\n');
  const kept = lines.slice(-TAIL_LINES).join('\n');
  return lines.length > TAIL_LINES ? `[… ${lines.length - TAIL_LINES} lignes coupées]\n${kept}` : kept;
}

function main() {
  // Entrée illisible : avertissement et sortie 0, sans rien lancer. Ce hook ne protège rien (la
  // garantie, c'est la CI), et bloquer sans pouvoir lire stop_hook_active risquerait une boucle.
  let input;
  try {
    input = JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    process.stderr.write('verify-before-stop : avertissement, entrée du hook illisible (JSON invalide), vérification sautée.\n');
    process.exit(0);
  }
  if (input?.stop_hook_active === true) process.exit(0);

  const projectDir = process.env.CLAUDE_PROJECT_DIR;
  if (!projectDir) throw new HookError('CLAUDE_PROJECT_DIR absent');
  if (!existsSync(projectDir) || !statSync(projectDir).isDirectory()) {
    throw new HookError(`projet introuvable (${projectDir})`);
  }
  if (!existsSync(join(projectDir, '.claude', LOCK))) process.exit(0);

  for (const [label, args] of [
    ['npm run typecheck', ['run', 'typecheck']],
    ['npm test', ['test']],
  ]) {
    const result = spawnSync('npm', args, { cwd: projectDir, encoding: 'utf8' });
    if (result.error) throw new HookError(`« ${label} » n'a pas pu être lancé (${result.error.message})`);
    if (result.status !== 0) {
      const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
      fail(`« ${label} » échoue (code ${result.status}). Fin du rapport :\n${tail(output)}`);
    }
  }

  process.exit(0);
}

try {
  main();
} catch (error) {
  const cause = error instanceof HookError ? error.message : `erreur imprévue : ${error?.stack ?? error}`;
  fail(`vérification impossible, ${cause}.`);
}
