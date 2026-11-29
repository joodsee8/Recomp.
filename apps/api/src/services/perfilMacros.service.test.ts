import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularTMB,
  calcularMeta,
  perfilCompleto,
  validarCamposPerfil
} from './perfilMacros.service';
import type { IPerfil } from '../models/User.model';

/** El perfil de referencia: el mismo con el que se calculó la meta general de dieta.json. */
const PERFIL_REFERENCIA: Required<IPerfil> = {
  pesoKg: 88,
  alturaCm: 175,
  edad: 20,
  sexo: 'hombre',
  nivelActividad: 'moderado',
  objetivo: 'recomposicion'
};

test('calcularTMB: Mifflin-St Jeor para hombre (88 kg, 175 cm, 20 años)', () => {
  // 10·88 + 6.25·175 − 5·20 + 5 = 1878.75
  assert.equal(calcularTMB(PERFIL_REFERENCIA), 1878.75);
});

test('calcularTMB: mujer resta 161 en vez de sumar 5', () => {
  // 10·60 + 6.25·165 − 5·25 − 161 = 1345.25
  assert.equal(
    calcularTMB({ pesoKg: 60, alturaCm: 165, edad: 25, sexo: 'mujer', nivelActividad: 'ligero', objetivo: 'mantener' }),
    1345.25
  );
});

test('calcularMeta: perfil de referencia da la meta esperada', () => {
  const meta = calcularMeta(PERFIL_REFERENCIA);
  // TDEE 1878.75 × 1.55 = 2912.06; × 0.90 (recomposición) = 2621 kcal
  assert.equal(meta.calorias, 2621);
  // Proteína 2.2 g/kg
  assert.equal(meta.proteinaG, 193.6);
  // Grasa 25% de las kcal / 9
  assert.equal(meta.grasasG, 72.8);
  // Fibra 14 g / 1000 kcal
  assert.equal(meta.fibraG, 37);
  // Carbos: el resto. La suma de macros debe cuadrar con las kcal.
  const kcalReconstruidas = meta.proteinaG * 4 + meta.carbohidratosG * 4 + meta.grasasG * 9;
  assert.ok(Math.abs(kcalReconstruidas - meta.calorias) < 1);
});

test('calcularMeta: bajar usa más déficit que recomposición, subir suma', () => {
  const base = calcularMeta(PERFIL_REFERENCIA);
  const bajar = calcularMeta({ ...PERFIL_REFERENCIA, objetivo: 'bajar' });
  const subir = calcularMeta({ ...PERFIL_REFERENCIA, objetivo: 'subir' });
  assert.ok(bajar.calorias < base.calorias);
  assert.ok(subir.calorias > base.calorias);
});

test('perfilCompleto: solo es true con los 6 datos', () => {
  assert.equal(perfilCompleto(PERFIL_REFERENCIA), true);
  assert.equal(perfilCompleto({ pesoKg: 88 }), false);
  assert.equal(perfilCompleto(undefined), false);
  assert.equal(perfilCompleto(null), false);
});

test('validarCamposPerfil: rechaza valores fuera de rango y acepta válidos', () => {
  assert.deepEqual(validarCamposPerfil({}), []);
  assert.ok(validarCamposPerfil({ pesoKg: 10 }).length > 0);
  assert.ok(validarCamposPerfil({ pesoKg: 500 }).length > 0);
  assert.ok(validarCamposPerfil({ edad: 5 }).length > 0);
  assert.ok(validarCamposPerfil({ sexo: 'otro' }).length > 0);
  assert.ok(validarCamposPerfil({ nivelActividad: 'extremo' }).length > 0);
  assert.deepEqual(validarCamposPerfil({ pesoKg: 88, edad: 20, sexo: 'mujer' }), []);
});
