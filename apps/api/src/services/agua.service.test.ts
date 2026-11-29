import test from 'node:test';
import assert from 'node:assert/strict';
import { metaAguaMl, resumenAgua } from './agua.service';

test('metaAguaMl: 35 ml por kg de peso corporal', () => {
  assert.equal(metaAguaMl(80), 2800);
  assert.equal(metaAguaMl(60), 2100);
});

test('metaAguaMl: sin peso conocido la meta es 2500 ml', () => {
  assert.equal(metaAguaMl(), 2500);
  assert.equal(metaAguaMl(undefined), 2500);
});

test('resumenAgua: porcentaje del total sobre la meta', () => {
  assert.deepEqual(resumenAgua(1250, 2500), {
    totalMl: 1250,
    metaMl: 2500,
    porcentaje: 50
  });
  assert.deepEqual(resumenAgua(2500, 2500), {
    totalMl: 2500,
    metaMl: 2500,
    porcentaje: 100
  });
});

test('resumenAgua: sin meta el porcentaje es 0', () => {
  assert.deepEqual(resumenAgua(500, 0), {
    totalMl: 500,
    metaMl: 0,
    porcentaje: 0
  });
});
