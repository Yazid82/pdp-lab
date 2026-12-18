import { describe, expect, it } from 'vitest';
import { assignRequestId, readRequestId, REQUEST_ID_HEADER } from './requestId';

// Identifiant de requête (module 18, O1-5) : posé par le middleware, toujours réécrit.
const TEMOIN = 'TEMOIN-OBS-7f3a';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('assignRequestId', () => {
  it('O1-5 : pose un UUID dans x-request-id et le renvoie', () => {
    const headers = new Headers();
    const id = assignRequestId(headers);
    expect(id).toMatch(UUID);
    expect(headers.get(REQUEST_ID_HEADER)).toBe(id);
  });

  it('O1-5 : écrase la valeur envoyée par le client', () => {
    const headers = new Headers({ [REQUEST_ID_HEADER]: TEMOIN });
    const id = assignRequestId(headers);
    expect(headers.get(REQUEST_ID_HEADER)).toBe(id);
    expect(headers.get(REQUEST_ID_HEADER)).not.toContain(TEMOIN);
  });

  it('O1-5 : deux appels donnent deux UUID différents', () => {
    expect(assignRequestId(new Headers())).not.toBe(assignRequestId(new Headers()));
  });
});

describe('readRequestId', () => {
  it('O1-5 : accepte un UUID', () => {
    const id = '3f2c8a4e-1b6d-4c3a-9e2f-7a1b2c3d4e5f';
    expect(readRequestId(id)).toBe(id);
  });

  it.each([null, undefined, '', TEMOIN, '3f2c8a4e-1b6d-4c3a-9e2f-7a1b2c3d4e5f-x'])(
    'O1-5 : génère un nouvel UUID pour %s',
    (value) => {
      const id = readRequestId(value);
      expect(id).toMatch(UUID);
      expect(id).not.toContain(TEMOIN);
    },
  );
});
