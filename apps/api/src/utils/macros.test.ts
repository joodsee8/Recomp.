import test from 'node:test';
import assert from 'node:assert/strict';
import { escalarMacrosPorGramos, sumarMacros, restarMacros, MACROS_EN_CERO } from './macros';

const POLLO_100G = { calorias: 165, proteinaG: 31, carbohidratosG: 0, grasasG: 3.6, fibraG: 0 };

test('escalarMacrosPorGramos: 200 g de pollo = el doble que 100 g', () => {
  assert.deepEqual(escalarMacrosPorGramos(POLLO_100G, 200), {
    calorias: 330,
    proteinaG: 62,
    carbohidratosG: 0,
    grasasG: 7.2,
    fibraG: 0
  });
});

test('escalarMacrosPorGramos: 50 g es la mitad', () => {
  const mitad = escalarMacrosPorGramos(POLLO_100G, 50);
  assert.equal(mitad.calorias, 83); // 82.5 redondeado
  assert.equal(mitad.proteinaG, 15.5);
});

test('sumarMacros: acumula dos consumos', () => {
  const total = sumarMacros(escalarMacrosPorGramos(POLLO_100G, 100), escalarMacrosPorGramos(POLLO_100G, 100));
  assert.equal(total.calorias, 330);
  assert.equal(total.proteinaG, 62);
});

test('restarMacros: nunca baja de cero (no hay macros negativas)', () => {
  const resultado = restarMacros(MACROS_EN_CERO, POLLO_100G);
  assert.deepEqual(resultado, MACROS_EN_CERO);
});

test('restarMacros: resta parcial correcta', () => {
  const resultado = restarMacros(
    { calorias: 500, proteinaG: 40, carbohidratosG: 50, grasasG: 20, fibraG: 5 },
    POLLO_100G
  );
  assert.equal(resultado.calorias, 335);
  assert.equal(resultado.proteinaG, 9);
});
