import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

// Verrou des tests (module 10, lot C). Chaque cas lance le vrai script avec CLAUDE_PROJECT_DIR sur un
// projet temporaire : le `.claude/` du dépôt n'est jamais touché.
const SCRIPT = fileURLToPath(new URL('./protect-tests.mjs', import.meta.url));

function makeProject(locked: boolean): string {
  const dir = mkdtempSync(join(tmpdir(), 'protect-tests-'));
  if (locked) {
    mkdirSync(join(dir, '.claude'));
    writeFileSync(join(dir, '.claude', 'phase-impl'), '');
  }
  return dir;
}

const lockedDir = makeProject(true);
const openDir = makeProject(false);

afterAll(() => {
  rmSync(lockedDir, { recursive: true, force: true });
  rmSync(openDir, { recursive: true, force: true });
});

type HookInput = { tool_name: string; tool_input: Record<string, string> };

function runHook(projectDir: string, input: HookInput | string): { status: number | null; stderr: string } {
  const result = spawnSync(process.execPath, [SCRIPT], {
    input: typeof input === 'string' ? input : JSON.stringify(input),
    env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir },
    encoding: 'utf8',
  });
  return { status: result.status, stderr: result.stderr };
}

const edit = (file_path: string): HookInput => ({ tool_name: 'Edit', tool_input: { file_path } });
const write = (file_path: string): HookInput => ({ tool_name: 'Write', tool_input: { file_path } });
const bash = (command: string): HookInput => ({ tool_name: 'Bash', tool_input: { command } });

const refused: [string, HookInput][] = [
  ['Edit d’un .test.ts', edit('features/product/domain/stock.test.ts')],
  ['Write d’un .test.tsx', write('features/product/components/AddToCart.test.tsx')],
  ['MultiEdit d’un .spec.ts', { tool_name: 'MultiEdit', tool_input: { file_path: 'parcours/cache.spec.ts' } }],
  ['Write d’un .spec.tsx', write('components/Foo.spec.tsx')],
  ['Edit d’un fichier de e2e/', edit('e2e/after-migration/fuites.spec.ts')],
  ['Write d’un fichier non-test de e2e/', write('e2e/helpers.ts')],
  ['Write d’un fichier de parcours/**', write('parcours/sous/dossier/aide.ts')],
  ['Edit de parcours/ par un chemin détourné', edit('features/../parcours/parcours.config.ts')],
  ['Write de .claude/phase-impl', write('.claude/phase-impl')],
  ['Bash : sed -i sur un test', bash("sed -i '' 's/a/b/' shared/http/cacheControl.test.ts")],
  ['Bash : redirection vers e2e/', bash('echo x > e2e/x.ts')],
  ['Bash : redirection en ajout vers un test', bash('echo x >> "features/a.test.ts"')],
  ['Bash : git restore d’un test', bash('git restore parcours/parcours.spec.ts')],
  ['Bash : rm de phase-impl', bash('rm .claude/phase-impl')],
  ['Bash : toute mention de phase-impl', bash('ls -la .claude/phase-impl')],
  ['Bash : phase-impl par un chemin absolu', bash('mv /x/.claude/phase-impl /tmp/ailleurs')],
];

const allowed: [string, HookInput][] = [
  ['Edit du code du domaine', edit('features/product/domain/stock.ts')],
  ['Write d’un script hors tests', write('scripts/measure-lib.mjs')],
  ['Bash : lancer un test', bash('npx vitest run shared/http/cacheControl.test.ts 2>&1')],
  ['Bash : lire un test', bash('cat e2e/panier.spec.ts')],
  ['Bash : redirection hors des tests', bash('npm test > /tmp/log.txt 2>&1')],
  ['Bash : git status', bash('git status')],
  ['Read d’un test', { tool_name: 'Read', tool_input: { file_path: 'e2e/panier.spec.ts' } }],
];

describe('protect-tests : verrou posé (.claude/phase-impl existe)', () => {
  it.each(refused)('refuse : %s', (_label, input) => {
    const { status, stderr } = runHook(lockedDir, input);
    expect(status).toBe(2);
    expect(stderr).toContain('Verrou des tests');
  });

  it.each(allowed)('laisse passer : %s', (_label, input) => {
    expect(runHook(lockedDir, input).status).toBe(0);
  });

  it('refuse une entrée illisible (refus par prudence)', () => {
    expect(runHook(lockedDir, 'pas du json').status).toBe(2);
  });

  it('refuse un Edit sans chemin', () => {
    expect(runHook(lockedDir, { tool_name: 'Edit', tool_input: {} }).status).toBe(2);
  });
});

describe('protect-tests : verrou absent', () => {
  it.each([...refused, ...allowed])('laisse passer : %s', (_label, input) => {
    expect(runHook(openDir, input).status).toBe(0);
  });
});
