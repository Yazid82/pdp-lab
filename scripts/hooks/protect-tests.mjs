#!/usr/bin/env node
// Verrou des tests (module 10, lot C) : hook PreToolUse de Claude Code.
// Tant que `.claude/phase-impl` existe, refuse toute modification des tests (*.test.ts(x),
// *.spec.ts(x), e2e/, parcours/) et toute commande Bash qui mentionne phase-impl (sinon un simple
// `rm` rouvrirait le verrou). Sortie 2 = refus (raison sur stderr, renvoyée à Claude), 0 = accord.
// Hook qui protège (module 14) : toute erreur (CLAUDE_PROJECT_DIR absent, projet introuvable, JSON
// illisible, champ manquant, exception imprévue) sort en 2. Les chemins viennent de
// CLAUDE_PROJECT_DIR, jamais du dossier courant.
// Limite : le contrôle des commandes Bash se fait au mieux (motifs d'écriture usuels), il ne voit pas
// un script qui écrirait lui-même dans un test.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

const LOCK = 'phase-impl';
const FILE_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const TEST_FILE = /\.(test|spec)\.tsx?$/;
const PROTECTED_DIRS = ['e2e', 'parcours'];
// Commandes qui modifient un fichier cité ailleurs dans la commande.
const WRITE_COMMAND = /\bsed\s+(-[a-zA-Z]*\s+)*-[a-zA-Z]*i|\btee\b|\brm\b|\bmv\b|\bcp\b|\btruncate\b|\bdd\b|\bperl\s+-[a-zA-Z]*i|\bgit\s+(checkout|restore|apply|stash|rm|mv)\b/;
// Cibles de redirection (`> f`, `>> f`), hors redirections de descripteur (`2>&1`).
const REDIRECT_TARGET = /(?<![0-9&])>>?\s*(?!&)(['"]?)([^\s'";|&]+)\1/g;
// Chemins cités dans une commande.
const PATH_TOKEN = /[^\s'"`;|&<>()]+/g;

function deny(reason) {
  process.stderr.write(`Verrou des tests (.claude/${LOCK}) : ${reason}\n`);
  process.exit(2);
}

/** Erreur du hook : refus par prudence, avec la cause. */
class HookError extends Error {}

function projectDirFromEnv() {
  const dir = process.env.CLAUDE_PROJECT_DIR;
  if (!dir) throw new HookError('CLAUDE_PROJECT_DIR absent');
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new HookError(`projet introuvable (${dir})`);
  return dir;
}

function main() {
  const projectDir = projectDirFromEnv();

  /** Chemin relatif au projet, séparé par des `/`. */
  const toProjectPath = (path) => {
    const abs = isAbsolute(path) ? path : resolve(projectDir, path);
    return relative(projectDir, abs).split(sep).join('/');
  };

  const isProtectedPath = (path) => {
    const rel = toProjectPath(path);
    if (TEST_FILE.test(rel)) return true;
    if (rel === `.claude/${LOCK}`) return true;
    return PROTECTED_DIRS.some((dir) => rel === dir || rel.startsWith(`${dir}/`));
  };

  const checkBash = (command) => {
    if (command.includes(LOCK)) deny(`commande refusée, elle mentionne ${LOCK}.`);
    for (const [, , target] of command.matchAll(REDIRECT_TARGET)) {
      if (isProtectedPath(target)) deny(`redirection vers un test refusée (${target}).`);
    }
    if (WRITE_COMMAND.test(command)) {
      const hit = (command.match(PATH_TOKEN) ?? []).find(isProtectedPath);
      if (hit) deny(`commande d'écriture sur un test refusée (${hit}).`);
    }
  };

  if (!existsSync(join(projectDir, '.claude', LOCK))) process.exit(0);

  let input;
  try {
    input = JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    throw new HookError('entrée du hook illisible (JSON invalide)');
  }

  const tool = input?.tool_name;
  if (typeof tool !== 'string') throw new HookError('champ tool_name manquant');
  const toolInput = input.tool_input;
  if (toolInput === null || typeof toolInput !== 'object') throw new HookError('champ tool_input manquant');

  if (FILE_TOOLS.has(tool)) {
    const path = toolInput.file_path ?? toolInput.notebook_path;
    if (typeof path !== 'string') throw new HookError(`${tool} sans chemin de fichier`);
    if (isProtectedPath(path)) deny(`${tool} refusé sur ${toProjectPath(path)}.`);
  } else if (tool === 'Bash') {
    if (typeof toolInput.command !== 'string') throw new HookError('Bash sans champ command');
    checkBash(toolInput.command);
  }

  process.exit(0);
}

try {
  main();
} catch (error) {
  const cause = error instanceof HookError ? error.message : `erreur imprévue : ${error?.stack ?? error}`;
  deny(`${cause}, refus par prudence.`);
}
