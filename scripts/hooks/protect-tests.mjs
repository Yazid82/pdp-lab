#!/usr/bin/env node
// Verrou des tests (module 10, lot C) : hook PreToolUse de Claude Code.
// Tant que `.claude/phase-impl` existe, refuse toute modification des tests (*.test.ts(x),
// *.spec.ts(x), e2e/, parcours/) et toute commande Bash qui mentionne phase-impl (sinon un simple
// `rm` rouvrirait le verrou). Sortie 2 = refus (raison sur stderr, renvoyée à Claude), 0 = accord.
// Limite : le contrôle des commandes Bash se fait au mieux (motifs d'écriture usuels), il ne voit pas
// un script qui écrirait lui-même dans un test.
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';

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

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

function deny(reason) {
  process.stderr.write(`Verrou des tests (.claude/${LOCK}) : ${reason}\n`);
  process.exit(2);
}

/** Chemin relatif au projet, séparé par des `/`. */
function toProjectPath(path) {
  const abs = isAbsolute(path) ? path : resolve(projectDir, path);
  return relative(projectDir, abs).split(sep).join('/');
}

function isProtectedPath(path) {
  const rel = toProjectPath(path);
  if (TEST_FILE.test(rel)) return true;
  if (rel === `.claude/${LOCK}`) return true;
  return PROTECTED_DIRS.some((dir) => rel === dir || rel.startsWith(`${dir}/`));
}

function checkBash(command) {
  if (command.includes(LOCK)) deny(`commande refusée, elle mentionne ${LOCK}.`);
  for (const [, , target] of command.matchAll(REDIRECT_TARGET)) {
    if (isProtectedPath(target)) deny(`redirection vers un test refusée (${target}).`);
  }
  if (WRITE_COMMAND.test(command)) {
    const hit = (command.match(PATH_TOKEN) ?? []).find(isProtectedPath);
    if (hit) deny(`commande d'écriture sur un test refusée (${hit}).`);
  }
}

if (!existsSync(resolve(projectDir, '.claude', LOCK))) process.exit(0);

let input;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  deny('entrée du hook illisible, refus par prudence.');
}

const tool = input?.tool_name;
const toolInput = input?.tool_input ?? {};

if (FILE_TOOLS.has(tool)) {
  const path = toolInput.file_path ?? toolInput.notebook_path;
  if (typeof path !== 'string') deny(`${tool} sans chemin de fichier, refus par prudence.`);
  if (isProtectedPath(path)) deny(`${tool} refusé sur ${toProjectPath(path)}.`);
} else if (tool === 'Bash') {
  checkBash(typeof toolInput.command === 'string' ? toolInput.command : '');
}

process.exit(0);
