import test from 'node:test';
import assert from 'node:assert/strict';
import { redactarRespuestaLocal } from './chatRespuestas.service';

const RESUMEN_BASE = {
  totales: { calorias: 1200, proteinaG: 90, carbohidratosG: 120, grasasG: 40, fibraG: 15 },
  meta: { calorias: 2550, proteinaG: 195, carbohidratosG: 285, grasasG: 70, fibraG: 35 },
  restante: { calorias: 1350, proteinaG: 105, carbohidratosG: 165, grasasG: 30, fibraG: 20 },
  porcentajeCumplido: { calorias: 47, proteinaG: 46, carbohidratosG: 42, grasasG: 57 }
};

test('alimento_registrado: confirma nombre, cantidad y lo que queda', () => {
  const mensaje = redactarRespuestaLocal({
    tipo: 'alimento_registrado',
    datos: {
      ...RESUMEN_BASE,
      alimentoRegistrado: {
        nombre: 'Pechuga de pollo',
        cantidadG: 200,
        macros: { calorias: 330, proteinaG: 62, carbohidratosG: 0, grasasG: 7.2, fibraG: 0 }
      }
    }
  });
  assert.match(mensaje, /200 g de Pechuga de pollo/);
  assert.match(mensaje, /330 kcal/);
  assert.match(mensaje, /1350 kcal/);
});

test('resumen_dia: resume calorías y proteína con porcentajes', () => {
  const mensaje = redactarRespuestaLocal({ tipo: 'resumen_dia', datos: RESUMEN_BASE });
  assert.match(mensaje, /1200 de 2550 kcal \(47%\)/);
  assert.match(mensaje, /90 de 195 g de proteína \(46%\)/);
});

test('alimento_eliminado: aclara cuando había varias coincidencias', () => {
  const mensaje = redactarRespuestaLocal({
    tipo: 'alimento_eliminado',
    datos: {
      ...RESUMEN_BASE,
      alimentoEliminado: { nombre: 'Avena', cantidadG: 50 },
      huboVariasCoincidencias: true
    }
  });
  assert.match(mensaje, /Borré Avena \(50 g\)/);
  assert.match(mensaje, /más reciente que coincidía/);
});

test('busqueda_alimento: lista hasta 3 candidatos con macros por 100 g', () => {
  const mensaje = redactarRespuestaLocal({
    tipo: 'busqueda_alimento',
    datos: {
      busqueda: 'pollo',
      candidatos: [
        { nombre: 'Pechuga de pollo', macrosPor100g: { calorias: 165, proteinaG: 31, carbohidratosG: 0, grasasG: 3.6, fibraG: 0 } },
        { nombre: 'Muslo de pollo', macrosPor100g: { calorias: 209, proteinaG: 26, carbohidratosG: 0, grasasG: 11, fibraG: 0 } }
      ]
    }
  });
  assert.match(mensaje, /Pechuga de pollo: 165 kcal, 31 g proteína/);
  assert.match(mensaje, /Muslo de pollo: 209 kcal/);
});

test('busqueda_alimento: sin candidatos avisa que no está en el catálogo', () => {
  const mensaje = redactarRespuestaLocal({ tipo: 'busqueda_alimento', datos: { busqueda: 'xyz', candidatos: [] } });
  assert.match(mensaje, /No encontré "xyz" en el catálogo/);
});

test('nada_que_eliminar: usa el motivo tal cual', () => {
  const mensaje = redactarRespuestaLocal({
    tipo: 'nada_que_eliminar',
    datos: { motivo: 'No hay nada registrado ese día para eliminar' }
  });
  assert.match(mensaje, /No pude borrarlo: No hay nada registrado ese día para eliminar/);
});
