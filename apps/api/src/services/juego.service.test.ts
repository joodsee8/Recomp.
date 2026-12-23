import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  nivelDesdeXp,
  premiosDelDia,
  misionesDelDia,
  calcularRacha,
  jefeDeLaSemana,
  tirarCaja,
  type MetricasDia
} from './juego.service';

const base: MetricasDia = {
  seriesCompletadas: 0,
  recordsPersonales: 0,
  entrenoHoy: false,
  alimentosRegistrados: 0,
  proteinaG: 0,
  metaProteinaG: 180,
  aguaMl: 0,
  metaAguaMl: 3000,
  pesoRegistrado: false
};

test('nivel sube con la curva y da título', () => {
  assert.equal(nivelDesdeXp(0).nivel, 1);
  assert.equal(nivelDesdeXp(100).nivel, 2);
  assert.ok(nivelDesdeXp(5000).nivel > 5);
  assert.equal(nivelDesdeXp(5000).titulo, 'Máquina');
});

test('premios idempotentes por clave y con tope de series', () => {
  const m = { ...base, entrenoHoy: true, seriesCompletadas: 30, aguaMl: 1500, pesoRegistrado: true };
  const premios = premiosDelDia('2026-12-23', m);
  const claves = premios.map((p) => p.clave);
  assert.equal(new Set(claves).size, claves.length);
  assert.equal(premios.filter((p) => p.clave.startsWith('serie:')).length, 20);
  assert.equal(premios.filter((p) => p.clave.startsWith('agua:')).length, 3);
  assert.deepEqual(premiosDelDia('2026-12-23', m), premios);
});

test('misiones: 3 deterministas por fecha y se completan con métricas', () => {
  const a = misionesDelDia('2026-12-23', base);
  const b = misionesDelDia('2026-12-23', base);
  assert.equal(a.length, 3);
  assert.deepEqual(a.map((x) => x.id), b.map((x) => x.id));
  const lleno: MetricasDia = {
    seriesCompletadas: 20,
    recordsPersonales: 2,
    entrenoHoy: true,
    alimentosRegistrados: 5,
    proteinaG: 200,
    metaProteinaG: 180,
    aguaMl: 3200,
    metaAguaMl: 3000,
    pesoRegistrado: true
  };
  assert.ok(misionesDelDia('2026-12-23', lleno).every((x) => x.completada));
});

test('racha con escudo semanal protege un día perdido', () => {
  const dias = new Set(['2026-12-23', '2026-12-22', '2026-12-20', '2026-12-19']);
  const r = calcularRacha(dias, '2026-12-23', 0);
  assert.equal(r.racha, 4);
  assert.equal(r.escudoUsado, true);
  assert.equal(calcularRacha(new Set(), '2026-12-23', 0).racha, 0);
  const ayer = calcularRacha(new Set(['2026-12-22']), '2026-12-23', 0);
  assert.equal(ayer.racha, 1);
});

test('jefe cae con 4 entrenamientos y 60 series', () => {
  assert.equal(jefeDeLaSemana('2026-12-21', 4, 60).derrotado, true);
  assert.equal(jefeDeLaSemana('2026-12-21', 1, 12).derrotado, false);
});

test('caja: resultados según azar', () => {
  assert.equal(tirarCaja(() => 0.01).tipo, 'titulo');
  assert.equal(tirarCaja(() => 0.1).tipo, 'escudo');
  assert.equal(tirarCaja(() => 0.2).xp, 100);
  assert.equal(tirarCaja(() => 0.9).xp, 15);
});
