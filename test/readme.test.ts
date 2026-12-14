import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bloque, sincronizar } from '../scripts/readme-example.ts';

describe('README', () => {
  it.each(['README.md', 'README.es.md'])('%s trae el ejemplo vigente', (f) => {
    const texto = readFileSync(resolve(import.meta.dirname, '..', f), 'utf8');
    expect(texto).toContain(bloque());
    expect(sincronizar(texto)).toBe(texto);
  });
});
