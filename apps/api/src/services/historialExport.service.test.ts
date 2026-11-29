import test from 'node:test';
import assert from 'node:assert/strict';
import { construirCsvHistorial, CABECERA_CSV_HISTORIAL } from './historialExport.service';

const DIA_1 = {
  fecha: '2026-11-27',
  calorias: 2100,
  proteinaG: 150,
  carbohidratosG: 200,
  grasasG: 70,
  fibraG: 30,
  entrenamientos: 1,
  series: 12
};

const DIA_2 = {
  fecha: '2026-11-28',
  calorias: 0,
  proteinaG: 0,
  carbohidratosG: 0,
  grasasG: 0,
  fibraG: 0,
  entrenamientos: 0,
  series: 0
};

test('construirCsvHistorial: cabecera exacta y 2 filas con saltos \\n', () => {
  const csv = construirCsvHistorial([DIA_1, DIA_2]);
  assert.equal(
    csv,
    [
      'fecha,calorias_kcal,proteina_g,carbohidratos_g,grasas_g,fibra_g,entrenamientos,series',
      '2026-11-27,2100,150,200,70,30,1,12',
      '2026-11-28,0,0,0,0,0,0,0'
    ].join('\n')
  );
});

test('construirCsvHistorial: sin días solo queda la cabecera', () => {
  assert.equal(construirCsvHistorial([]), CABECERA_CSV_HISTORIAL);
});
