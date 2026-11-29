import test from 'node:test';
import assert from 'node:assert/strict';
import { agregarCompras, construirPlanSugerido } from './dieta.service';
import type { IComida } from '../models/Comida.model';
import type { IDiaPlan } from '../models/PlanDieta.model';

/** Comida de catálogo mínima (solo los campos que usa la lógica pura). */
function comidaCatalogo(
  comidaId: string,
  ingredientes: { alimentoId: string; cantidadG: number }[]
): IComida {
  return { comidaId, nombre: comidaId, ingredientes } as unknown as IComida;
}

function dia(diaNum: number, comidas: IDiaPlan['comidas']): IDiaPlan {
  return { dia: diaNum, comidas };
}

test('agregarCompras: suma gramos del mismo alimento en varios días', () => {
  const compras = agregarCompras(
    [
      dia(0, [{ tipo: 'desayuno', alimentoId: 'pollo', cantidadG: 150 }]),
      dia(1, [{ tipo: 'comida', alimentoId: 'pollo', cantidadG: 200 }]),
      dia(2, [{ tipo: 'cena', alimentoId: 'arroz', cantidadG: 100 }])
    ],
    new Map()
  );

  assert.equal(compras.length, 2);
  assert.equal(compras.find((c) => c.alimentoId === 'pollo')?.totalG, 350);
  assert.equal(compras.find((c) => c.alimentoId === 'arroz')?.totalG, 100);
});

test('agregarCompras: resuelve ingredientes de comidaId × porciones y los combina con entradas directas', () => {
  const comidasPorId = new Map<string, IComida>([
    [
      'almuerzo_pollo',
      comidaCatalogo('almuerzo_pollo', [
        { alimentoId: 'pollo', cantidadG: 150 },
        { alimentoId: 'arroz', cantidadG: 100 }
      ])
    ]
  ]);

  const compras = agregarCompras(
    [
      dia(0, [
        { tipo: 'comida', comidaId: 'almuerzo_pollo', porciones: 2 },
        { tipo: 'cena', alimentoId: 'pollo', cantidadG: 50 }
      ])
    ],
    comidasPorId
  );

  // Pollo: 150×2 (comida) + 50 (directo) = 350; arroz: 100×2 = 200.
  assert.equal(compras.find((c) => c.alimentoId === 'pollo')?.totalG, 350);
  assert.equal(compras.find((c) => c.alimentoId === 'arroz')?.totalG, 200);
});

test('agregarCompras: porciones default 1 y comidaId desconocida se ignora', () => {
  const comidasPorId = new Map<string, IComida>([
    ['sopa', comidaCatalogo('sopa', [{ alimentoId: 'zanahoria', cantidadG: 80 }])]
  ]);

  const compras = agregarCompras(
    [dia(0, [{ tipo: 'cena', comidaId: 'sopa' }, { tipo: 'comida', comidaId: 'no_existe' }])],
    comidasPorId
  );

  assert.deepEqual(
    compras.map((c) => [c.alimentoId, c.totalG]),
    [['zanahoria', 80]]
  );
});

test('agregarCompras: ignora entradas con solo nombreLibre y cantidadG <= 0', () => {
  const compras = agregarCompras(
    [
      dia(0, [
        { tipo: 'comida', nombreLibre: 'Comida fuera de casa' },
        { tipo: 'cena', alimentoId: 'pollo', cantidadG: 0 },
        { tipo: 'desayuno', alimentoId: 'avena', cantidadG: 100 }
      ])
    ],
    new Map()
  );

  assert.deepEqual(
    compras.map((c) => [c.alimentoId, c.totalG]),
    [['avena', 100]]
  );
});

test('agregarCompras: resuelve nombre/categoría del mapa de alimentos y ordena por nombre', () => {
  const alimentosPorId = new Map([
    ['pollo', { nombre: 'Pollo', categoria: 'proteinas' }],
    ['arroz', { nombre: 'Arroz', categoria: 'carbohidratos' }]
  ]);

  const compras = agregarCompras(
    [dia(0, [{ tipo: 'comida', alimentoId: 'pollo', cantidadG: 100 }, { tipo: 'cena', alimentoId: 'arroz', cantidadG: 50 }])],
    new Map(),
    alimentosPorId
  );

  assert.deepEqual(compras, [
    { alimentoId: 'arroz', nombre: 'Arroz', categoria: 'carbohidratos', totalG: 50 },
    { alimentoId: 'pollo', nombre: 'Pollo', categoria: 'proteinas', totalG: 100 }
  ]);
});

test('construirPlanSugerido: cubre 7 días con desayuno/comida/cena y rota sin repetir dos días seguidos', () => {
  const porTipo: Record<string, IComida[]> = {
    desayuno: [comidaCatalogo('d1', []), comidaCatalogo('d2', [])],
    comida: [comidaCatalogo('c1', []), comidaCatalogo('c2', []), comidaCatalogo('c3', [])],
    cena: [comidaCatalogo('n1', [])]
  };

  const dias = construirPlanSugerido(porTipo);

  assert.equal(dias.length, 7);
  assert.deepEqual(
    dias.map((d) => d.dia),
    [0, 1, 2, 3, 4, 5, 6]
  );

  for (const d of dias) {
    // Sin snack en el catálogo: no hay snack en el plan.
    assert.deepEqual(
      d.comidas.map((c) => c.tipo),
      ['desayuno', 'comida', 'cena']
    );
    assert.ok(d.comidas.every((c) => c.porciones === 1));
  }

  // Rotación: el desayuno alterna d1/d2 y la comida rota c1/c2/c3.
  assert.equal(dias[0].comidas[0].comidaId, 'd1');
  assert.equal(dias[1].comidas[0].comidaId, 'd2');
  assert.equal(dias[2].comidas[0].comidaId, 'd1');
  assert.equal(dias[0].comidas[1].comidaId, 'c1');
  assert.equal(dias[1].comidas[1].comidaId, 'c2');
  assert.equal(dias[2].comidas[1].comidaId, 'c3');
  assert.equal(dias[3].comidas[1].comidaId, 'c1');

  // Ningún tipo repite la misma comida dos días seguidos.
  for (let i = 1; i < 7; i++) {
    for (const tipo of ['desayuno', 'comida'] as const) {
      assert.notEqual(
        dias[i].comidas.find((c) => c.tipo === tipo)?.comidaId,
        dias[i - 1].comidas.find((c) => c.tipo === tipo)?.comidaId
      );
    }
  }

  // Una sola opción (cena n1) se repite porque no hay alternativa.
  assert.ok(dias.every((d) => d.comidas[2].comidaId === 'n1'));
});

test('construirPlanSugerido: omite el tipo sin comidas y añade snack si lo hay', () => {
  const dias = construirPlanSugerido({
    desayuno: [comidaCatalogo('d1', [])],
    snack: [comidaCatalogo('s1', []), comidaCatalogo('s2', [])]
  });

  assert.equal(dias.length, 7);
  for (const d of dias) {
    assert.deepEqual(
      d.comidas.map((c) => c.tipo),
      ['desayuno', 'snack']
    );
  }
  assert.equal(dias[0].comidas[1].comidaId, 's1');
  assert.equal(dias[1].comidas[1].comidaId, 's2');
});

test('construirPlanSugerido: catálogo vacío da 7 días sin comidas (no falla)', () => {
  const dias = construirPlanSugerido({});
  assert.equal(dias.length, 7);
  assert.ok(dias.every((d) => d.comidas.length === 0));
});
