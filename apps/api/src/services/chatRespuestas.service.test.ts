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

import { construirOpcionesCantidad } from './chatRespuestas.service';

test('opciones de cantidad: piezas convierten a gramos con la porción común', () => {
  const opciones = construirOpcionesCantidad({
    alimentoId: 'taco_pastor',
    nombre: 'Taco al pastor',
    porcionComunG: 90,
    porcionComunNombre: '1 taco'
  });
  assert.equal(opciones.length, 4);
  assert.equal(opciones[0].etiqueta, '1 taco (90 g)');
  assert.deepEqual(opciones[0].accion, {
    tipo: 'registrar_alimento',
    alimentoId: 'taco_pastor',
    cantidadG: 90,
    etiquetaCantidad: '1 taco'
  });
  assert.equal(opciones[1].etiqueta, '2 × 1 taco (180 g)');
  assert.equal(opciones[1].accion?.tipo === 'registrar_alimento' && opciones[1].accion.cantidadG, 180);
  assert.equal(opciones[2].etiqueta, '100 g');
  assert.equal(opciones[3].etiqueta, 'Otra cantidad');
  assert.equal(opciones[3].accion, undefined);
});

test('opciones de cantidad: sin porción común solo gramos', () => {
  const opciones = construirOpcionesCantidad({ alimentoId: 'x', nombre: 'X' });
  assert.deepEqual(opciones.map((o) => o.etiqueta), ['100 g', 'Otra cantidad']);
});

test('alimento_registrado: muestra la etiqueta de piezas y los gramos', () => {
  const mensaje = redactarRespuestaLocal({
    tipo: 'alimento_registrado',
    datos: {
      ...RESUMEN_BASE,
      alimentoRegistrado: {
        nombre: 'Chilaquiles verdes con huevo',
        cantidadG: 350,
        etiquetaCantidad: '1 plato',
        macros: { calorias: 454, proteinaG: 16, carbohidratosG: 48, grasasG: 22, fibraG: 5 }
      }
    }
  });
  assert.match(mensaje, /1 plato \(350 g\) de Chilaquiles/);
});
