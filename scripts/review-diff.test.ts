import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

// Diff de relecture (module 14). Chaque cas lance le vrai script dans un dépôt git temporaire :
// master avec un commit, puis une branche avec un commit de plus (sauf mention contraire).
const SCRIPT = fileURLToPath(new URL('./review-diff.mjs', import.meta.url));

let repo = '';

function git(...args: string[]): string {
  const result = spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', ...args], {
    cwd: repo,
    encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
}

function makeRepo(withBranchCommit: boolean): void {
  repo = mkdtempSync(join(tmpdir(), 'review-diff-'));
  git('init', '-q', '-b', 'master');
  writeFileSync(join(repo, 'a.ts'), 'export const a = 1;\n');
  git('add', '.');
  git('commit', '-q', '-m', 'base');
  git('switch', '-q', '-c', 'lot');
  if (withBranchCommit) {
    writeFileSync(join(repo, 'a.ts'), 'export const a = 2;\n');
    writeFileSync(join(repo, 'b.ts'), 'export const b = 1;\n');
    git('add', '.');
    git('commit', '-q', '-m', 'lot');
  }
}

const target = () => join(repo, 'tmp', 'relecture.diff');

function run(cwd = repo): { status: number | null; stderr: string } {
  const result = spawnSync(process.execPath, [SCRIPT], { cwd, encoding: 'utf8' });
  return { status: result.status, stderr: result.stderr };
}

afterEach(() => rmSync(repo, { recursive: true, force: true }));

describe('review-diff', () => {
  it('écrit, dans l’ordre : sha de HEAD, --stat, diff complet ; crée tmp/', () => {
    makeRepo(true);
    expect(existsSync(join(repo, 'tmp'))).toBe(false);
    expect(run().status).toBe(0);

    const content = readFileSync(target(), 'utf8');
    const sha = git('rev-parse', 'HEAD');
    expect(content.split('\n')[0]).toBe(`HEAD ${sha}`);

    const statAt = content.indexOf('2 files changed');
    const diffAt = content.indexOf('diff --git a/a.ts b/a.ts');
    expect(statAt).toBeGreaterThan(0);
    expect(diffAt).toBeGreaterThan(statAt);
    expect(content).toContain('+export const a = 2;');
    expect(content).toContain('+export const b = 1;');
  });

  it('lancé depuis un sous-dossier → écrit à la racine du dépôt', () => {
    makeRepo(true);
    mkdirSync(join(repo, 'sous'));
    expect(run(join(repo, 'sous')).status).toBe(0);
    expect(existsSync(target())).toBe(true);
  });

  it('ignore le travail non commité', () => {
    makeRepo(true);
    writeFileSync(join(repo, 'c.ts'), 'export const brouillon = 1;\n');
    git('add', 'c.ts');
    expect(run().status).toBe(0);
    expect(readFileSync(target(), 'utf8')).not.toContain('brouillon');
  });

  it('diff vide → 1, aucun fichier, l’ancien est supprimé', () => {
    makeRepo(false);
    mkdirSync(join(repo, 'tmp'));
    writeFileSync(target(), 'ancien diff périmé');
    const { status, stderr } = run();
    expect(status).toBe(1);
    expect(stderr).toContain('rien à relire');
    expect(existsSync(target())).toBe(false);
  });

  it('pas de branche master → 1, aucun fichier', () => {
    makeRepo(true);
    git('branch', '-m', 'master', 'main');
    expect(run().status).toBe(1);
    expect(existsSync(target())).toBe(false);
  });
});
