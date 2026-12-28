import test from 'node:test';
import assert from 'node:assert/strict';
import { pistasValidas } from '../js/audio.js';
test('música: notas válidas, cuatro melodías regionales y bucles que cuadran', () => {
  const ps = pistasValidas(); for (const r of ['costa', 'sierra', 'amazonia', 'galapagos']) assert.ok(ps.some((p) => p.id === r));
  for (const p of ps) { for (const n of [...p.v.notas, ...p.b.notas]) assert.ok(Number.isFinite(n.f) && n.d > 0, p.id); assert.equal(p.v.largo % p.b.largo, 0, `${p.id}: ${p.v.largo}/${p.b.largo}`); }
});
