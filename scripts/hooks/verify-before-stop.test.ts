import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

// Vérification avant l'arrêt (module 14). Chaque cas lance le vrai script, avec un JSON sur l'entrée
// standard et CLAUDE_PROJECT_DIR sur un projet temporaire dont le package.json remplace typecheck et
// test par de petites commandes node : le vrai typecheck et les vrais tests du dépôt ne tournent pas.
// Le projet est en phase d'implémentation (`.claude/phase-impl`) sauf mention contraire.
const SCRIPT = fileURLToPath(new URL('./verify-before-stop.mjs', import.meta.url));

type Step = 'ok' | 'fail' | 'long-fail';

// Chaque étape laisse une trace (fichier <nom>.ran) pour vérifier ce qui a été lancé.
function stepScript(name: string, step: Step): string {
  const mark = `require('fs').writeFileSync('${name}.ran', '');`;
  if (step === 'ok') return `node -e "${mark}"`;
  const lines = step === 'long-fail' ? 100 : 3;
  return `node -e "${mark} for (let i = 1; i <= ${lines}; i++) console.log('${name} ligne ' + i); process.exit(1)"`;
}

let projectDir = '';

function makeProject(typecheck: Step, test: Step, phaseImpl = true): string {
  projectDir = mkdtempSync(join(tmpdir(), 'verify-before-stop-'));
  const scripts = { typecheck: stepScript('typecheck', typecheck), test: stepScript('test', test) };
  writeFileSync(join(projectDir, 'package.json'), JSON.stringify({ name: 'faux', private: true, scripts }));
  if (phaseImpl) {
    mkdirSync(join(projectDir, '.claude'));
    writeFileSync(join(projectDir, '.claude', 'phase-impl'), '');
  }
  return projectDir;
}

const ran = (name: string) => existsSync(join(projectDir, `${name}.ran`));

afterEach(() => rmSync(projectDir, { recursive: true, force: true }));

function runHook(dir: string | undefined, input: unknown): { status: number | null; stderr: string } {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.CLAUDE_PROJECT_DIR;
  if (dir !== undefined) env.CLAUDE_PROJECT_DIR = dir;
  const result = spawnSync(process.execPath, [SCRIPT], {
    input: typeof input === 'string' ? input : JSON.stringify(input),
    env,
    cwd: projectDir,
    encoding: 'utf8',
  });
  return { status: result.status, stderr: result.stderr };
}

const stop = (stop_hook_active: boolean) => ({ hook_event_name: 'Stop', stop_hook_active });

describe('verify-before-stop : pendant l’implémentation (.claude/phase-impl présent)', () => {
  it('tout passe → 0, typecheck puis tests lancés', () => {
    const dir = makeProject('ok', 'ok');
    expect(runHook(dir, stop(false))).toEqual({ status: 0, stderr: '' });
    expect(ran('typecheck')).toBe(true);
    expect(ran('test')).toBe(true);
  });

  it('typecheck échoue → 2 avec son rapport, tests non lancés', () => {
    const dir = makeProject('fail', 'ok');
    const { status, stderr } = runHook(dir, stop(false));
    expect(status).toBe(2);
    expect(stderr).toContain('npm run typecheck');
    expect(stderr).toContain('typecheck ligne 3');
    expect(ran('test')).toBe(false);
  });

  it('tests en échec → 2 avec leur rapport', () => {
    const dir = makeProject('ok', 'fail');
    const { status, stderr } = runHook(dir, stop(false));
    expect(status).toBe(2);
    expect(stderr).toContain('npm test');
    expect(stderr).toContain('test ligne 3');
  });

  it('rapport long → seulement la fin', () => {
    const dir = makeProject('ok', 'long-fail');
    const { status, stderr } = runHook(dir, stop(false));
    expect(status).toBe(2);
    expect(stderr).toContain('test ligne 100');
    expect(stderr).toContain('lignes coupées');
    expect(stderr).not.toContain('test ligne 50\n');
  });

  it('stop_hook_active vrai → 0 sans rien lancer, même en échec', () => {
    const dir = makeProject('fail', 'fail');
    expect(runHook(dir, stop(true))).toEqual({ status: 0, stderr: '' });
    expect(ran('typecheck')).toBe(false);
  });
});

describe('verify-before-stop : hors implémentation', () => {
  it('.claude/phase-impl absent → 0 sans rien lancer, même en échec', () => {
    const dir = makeProject('fail', 'fail', false);
    expect(runHook(dir, stop(false))).toEqual({ status: 0, stderr: '' });
    expect(ran('typecheck')).toBe(false);
    expect(ran('test')).toBe(false);
  });
});

describe('verify-before-stop : lecture de l’entrée', () => {
  it('JSON illisible → 0 avec un avertissement, rien lancé, même en échec', () => {
    const dir = makeProject('fail', 'fail');
    const { status, stderr } = runHook(dir, 'pas du json');
    expect(status).toBe(0);
    expect(stderr).toContain('avertissement');
    expect(stderr).toContain('illisible');
    expect(ran('typecheck')).toBe(false);
  });

  it('JSON valide sans stop_hook_active → vérifie (échec → 2)', () => {
    const dir = makeProject('fail', 'ok');
    expect(runHook(dir, { hook_event_name: 'Stop' }).status).toBe(2);
    expect(ran('typecheck')).toBe(true);
  });

  it('JSON valide, stop_hook_active vrai → toujours lu : 0 sans rien lancer', () => {
    const dir = makeProject('fail', 'fail');
    expect(runHook(dir, stop(true)).status).toBe(0);
    expect(ran('typecheck')).toBe(false);
  });
});

describe('verify-before-stop : erreurs → 2 avec un message clair', () => {
  it('CLAUDE_PROJECT_DIR absent, même lancé depuis le projet', () => {
    makeProject('ok', 'ok');
    const { status, stderr } = runHook(undefined, stop(false));
    expect(status).toBe(2);
    expect(stderr).toContain('CLAUDE_PROJECT_DIR absent');
  });

  it('projet introuvable', () => {
    const dir = makeProject('ok', 'ok');
    const { status, stderr } = runHook(join(dir, 'nexistepas'), stop(false));
    expect(status).toBe(2);
    expect(stderr).toContain('projet introuvable');
  });
});
