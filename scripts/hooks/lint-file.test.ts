import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

// Lint du fichier modifié (module 14). Chaque cas lance le vrai script, avec un JSON sur l'entrée
// standard et CLAUDE_PROJECT_DIR sur un projet temporaire : une config ESLint minimale (no-debugger en
// erreur, no-console en avertissement) et un lien vers le node_modules du dépôt.
const SCRIPT = fileURLToPath(new URL('./lint-file.mjs', import.meta.url));

const projectDir = mkdtempSync(join(tmpdir(), 'lint-file-'));
symlinkSync(join(process.cwd(), 'node_modules'), join(projectDir, 'node_modules'), 'dir');
writeFileSync(
  join(projectDir, 'eslint.config.mjs'),
  `import tsParser from '@typescript-eslint/parser';
export default [{
  files: ['**/*.ts', '**/*.tsx'],
  languageOptions: { parser: tsParser },
  rules: { 'no-debugger': 'error', 'no-console': 'warn' },
}];
`,
);

const BROKEN = 'export function f(n: number): number {\n  debugger;\n  return n;\n}\n';
const CLEAN = 'export function f(n: number): number {\n  return n;\n}\n';

function file(name: string, content: string): string {
  const path = join(projectDir, name);
  writeFileSync(path, content);
  return path;
}

afterAll(() => rmSync(projectDir, { recursive: true, force: true }));

function runHook(input: unknown): { status: number | null; stderr: string } {
  const result = spawnSync(process.execPath, [SCRIPT], {
    input: typeof input === 'string' ? input : JSON.stringify(input),
    env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir },
    encoding: 'utf8',
  });
  return { status: result.status, stderr: result.stderr };
}

const edit = (file_path: string) => ({ hook_event_name: 'PostToolUse', tool_name: 'Edit', tool_input: { file_path } });
const write = (file_path: string) => ({ hook_event_name: 'PostToolUse', tool_name: 'Write', tool_input: { file_path } });

describe('lint-file : erreurs ESLint → code 2, rapport sur stderr', () => {
  it('Edit d’un .ts en erreur', () => {
    const path = file('casse.ts', BROKEN);
    const { status, stderr } = runHook(edit(path));
    expect(status).toBe(2);
    expect(stderr).toContain('no-debugger');
    expect(stderr).toContain(path);
  });

  it('Write d’un .tsx en erreur', () => {
    const path = file('Casse.tsx', `export const A = () => {\n  debugger;\n  return <p>a</p>;\n};\n`);
    const { status, stderr } = runHook(write(path));
    expect(status).toBe(2);
    expect(stderr).toContain('no-debugger');
  });

  it('MultiEdit d’un .ts en erreur', () => {
    const path = file('multi.ts', BROKEN);
    const input = { hook_event_name: 'PostToolUse', tool_name: 'MultiEdit', tool_input: { file_path: path, edits: [] } };
    expect(runHook(input).status).toBe(2);
  });

  it('chemin relatif au projet', () => {
    file('relatif.ts', BROKEN);
    expect(runHook(edit('relatif.ts')).status).toBe(2);
  });
});

describe('lint-file : rien à signaler → code 0', () => {
  it('.ts propre', () => {
    expect(runHook(edit(file('propre.ts', CLEAN)))).toEqual({ status: 0, stderr: '' });
  });

  it('avertissement seul (no-console)', () => {
    expect(runHook(edit(file('warn.ts', 'console.log(1);\n'))).status).toBe(0);
  });

  it.each(['casse.mjs', 'casse.js', 'casse.md', 'casse.ts.bak'])('extension non lintée : %s', (name) => {
    expect(runHook(edit(file(name, 'debugger;\n'))).status).toBe(0);
  });

  it('fichier absent (supprimé depuis)', () => {
    expect(runHook(edit(join(projectDir, 'absent.ts'))).status).toBe(0);
  });

  it('entrée sans chemin', () => {
    expect(runHook({ tool_name: 'Edit', tool_input: {} }).status).toBe(0);
  });

  it('CLAUDE_PROJECT_DIR absent → 2 (pas de repli sur le dossier courant)', () => {
    const env: NodeJS.ProcessEnv = { ...process.env };
    delete env.CLAUDE_PROJECT_DIR;
    const path = file('sans-env.ts', CLEAN);
    const result = spawnSync(process.execPath, [SCRIPT], {
      input: JSON.stringify(edit(path)),
      env,
      cwd: projectDir,
      encoding: 'utf8',
    });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('CLAUDE_PROJECT_DIR absent');
  });

  it('entrée illisible', () => {
    expect(runHook('pas du json').status).toBe(0);
  });
});
