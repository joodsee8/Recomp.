import test from 'node:test';
import assert from 'node:assert/strict';
import { resumenTendencia } from './peso.service';

test('resumenTendencia: cambio y días entre el primer y último registro', () => {
  const tendencia = resumenTendencia([
    { fecha: '2026-01-01', pesoKg: 80 },
    { fecha: '2026-01-15', pesoKg: 78 }
  ]);
  assert.equal(tendencia.registros, 2);
  assert.equal(tendencia.inicioKg, 80);
  assert.equal(tendencia.actualKg, 78);
  assert.equal(tendencia.cambioKg, -2);
  assert.equal(tendencia.dias, 14);
});

test('resumenTendencia: cambio por semana (-2 kg en 14 días = -1 kg/semana)', () => {
  const tendencia = resumenTendencia([
    { fecha: '2026-01-01', pesoKg: 80 },
    { fecha: '2026-01-15', pesoKg: 78 }
  ]);
  assert.equal(tendencia.cambioPorSemanaKg, -1);
});

test('resumenTendencia: ordena por fecha aunque lleguen desordenados', () => {
  const tendencia = resumenTendencia([
    { fecha: '2026-01-15', pesoKg: 78 },
    { fecha: '2026-01-01', pesoKg: 80 }
  ]);
  assert.equal(tendencia.inicioKg, 80);
  assert.equal(tendencia.actualKg, 78);
  assert.equal(tendencia.cambioKg, -2);
});

test('resumenTendencia: con 1 registro no hay cambio ni cambio por semana', () => {
  const tendencia = resumenTendencia([{ fecha: '2026-01-01', pesoKg: 80 }]);
  assert.deepEqual(tendencia, {
    registros: 1,
    inicioKg: 80,
    actualKg: 80,
    cambioKg: 0,
    dias: 0,
    cambioPorSemanaKg: 0
  });
});

test('resumenTendencia: menos de 7 días entre registros da 0 por semana', () => {
  const tendencia = resumenTendencia([
    { fecha: '2026-01-01', pesoKg: 80 },
    { fecha: '2026-01-04', pesoKg: 79 }
  ]);
  assert.equal(tendencia.cambioKg, -1);
  assert.equal(tendencia.dias, 3);
  assert.equal(tendencia.cambioPorSemanaKg, 0);
});

test('resumenTendencia: vacío devuelve ceros y nulls', () => {
  assert.deepEqual(resumenTendencia([]), {
    registros: 0,
    inicioKg: null,
    actualKg: null,
    cambioKg: 0,
    dias: 0,
    cambioPorSemanaKg: 0
  });
});
