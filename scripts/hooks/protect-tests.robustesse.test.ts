import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

// Verrou des tests, robustesse (module 14) : un hook qui protège refuse (code 2) dès qu'il ne peut pas
// décider, et ses chemins viennent de CLAUDE_PROJECT_DIR, jamais du dossier courant.
const SCRIPT = fileURLToPath(new URL('./protect-tests.mjs', import.meta.url));

const lockedDir = mkdtempSync(join(tmpdir(), 'protect-locked-'));
mkdirSync(join(lockedDir, '.claude'));
writeFileSync(join(lockedDir, '.claude', 'phase-impl'), '');
const openDir = mkdtempSync(join(tmpdir(), 'protect-open-'));

afterAll(() => {
  rmSync(lockedDir, { recursive: true, force: true });
  rmSync(openDir, { recursive: true, force: true });
});

function runHook(input: unknown, opts: { projectDir?: string; cwd: string }): { status: number | null; stderr: string } {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.CLAUDE_PROJECT_DIR;
  if (opts.projectDir !== undefined) env.CLAUDE_PROJECT_DIR = opts.projectDir;
  const result = spawnSync(process.execPath, [SCRIPT], {
    input: typeof input === 'string' ? input : JSON.stringify(input),
    env,
    cwd: opts.cwd,
    encoding: 'utf8',
  });
  return { status: result.status, stderr: result.stderr };
}

const editTest = { tool_name: 'Edit', tool_input: { file_path: 'features/a.test.ts' } };
const editCode = { tool_name: 'Edit', tool_input: { file_path: 'features/a.ts' } };

describe('protect-tests : chemins calculés depuis CLAUDE_PROJECT_DIR', () => {
  it('CLAUDE_PROJECT_DIR absent → 2, même lancé depuis un projet sans verrou', () => {
    const { status, stderr } = runHook(editCode, { cwd: openDir });
    expect(status).toBe(2);
    expect(stderr).toContain('CLAUDE_PROJECT_DIR absent');
  });

  it('verrou vu dans CLAUDE_PROJECT_DIR, pas dans le dossier courant', () => {
    expect(runHook(editTest, { projectDir: lockedDir, cwd: openDir }).status).toBe(2);
    expect(runHook(editTest, { projectDir: openDir, cwd: lockedDir }).status).toBe(0);
  });

  it('projet introuvable → 2', () => {
    const { status, stderr } = runHook(editCode, { projectDir: join(openDir, 'nexistepas'), cwd: openDir });
    expect(status).toBe(2);
    expect(stderr).toContain('projet introuvable');
  });
});

describe('protect-tests : verrou posé, toute erreur → 2 avec un message clair', () => {
  const cases: [string, unknown, string][] = [
    ['JSON illisible', 'pas du json', 'illisible'],
    ['tool_name manquant', { tool_input: { file_path: 'features/a.ts' } }, 'tool_name manquant'],
    ['tool_input manquant', { tool_name: 'Edit' }, 'tool_input manquant'],
    ['Edit sans chemin', { tool_name: 'Edit', tool_input: {} }, 'sans chemin'],
    ['Bash sans command', { tool_name: 'Bash', tool_input: {} }, 'sans champ command'],
  ];

  it.each(cases)('%s', (_label, input, message) => {
    const { status, stderr } = runHook(input, { projectDir: lockedDir, cwd: lockedDir });
    expect(status).toBe(2);
    expect(stderr).toContain('Verrou des tests');
    expect(stderr).toContain(message);
    expect(stderr).toContain('refus par prudence');
  });
});
