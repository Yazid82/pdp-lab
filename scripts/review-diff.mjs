#!/usr/bin/env node
// Diff de relecture (module 14) : `npm run review:diff`, lancé après le commit et avant d'appeler le
// sous-agent relecteur (qui n'a que Read, Grep et Glob). Écrit tmp/relecture.diff à la racine du dépôt,
// dans cet ordre : le sha de HEAD, `git diff master...HEAD --stat`, puis le diff complet.
// Crée tmp/ lui-même. L'ancien fichier est supprimé d'abord : en cas d'échec (git en erreur, diff
// vide), il n'en reste aucun, et le relecteur s'arrête au lieu de relire un diff périmé.
// Sortie 0 = fichier écrit, 1 = rien écrit (raison sur stderr).
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = 'master';
const RANGE = `${BASE}...HEAD`;

function git(args, cwd) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (result.error) throw new Error(`git ${args.join(' ')} : ${result.error.message}`);
  if (result.status !== 0) throw new Error(`git ${args.join(' ')} : ${result.stderr.trim()}`);
  return result.stdout;
}

function stop(message) {
  process.stderr.write(`review:diff : ${message}\n`);
  process.exit(1);
}

let root;
try {
  root = git(['rev-parse', '--show-toplevel'], process.cwd()).trim();
} catch (error) {
  stop(`pas de dépôt git ici (${error.message}).`);
}

const target = join(root, 'tmp', 'relecture.diff');
rmSync(target, { force: true });

try {
  const sha = git(['rev-parse', 'HEAD'], root).trim();
  const stat = git(['diff', RANGE, '--stat'], root);
  const diff = git(['diff', RANGE], root);
  if (diff.trim() === '') stop(`aucun changement commité entre ${BASE} et HEAD (${sha}) : rien à relire.`);

  mkdirSync(join(root, 'tmp'), { recursive: true });
  writeFileSync(
    target,
    `HEAD ${sha}\n\n## git diff ${RANGE} --stat\n${stat}\n## git diff ${RANGE}\n${diff}`,
  );
  process.stdout.write(`review:diff : tmp/relecture.diff écrit (HEAD ${sha}).\n${stat}`);
} catch (error) {
  stop(error.message);
}
