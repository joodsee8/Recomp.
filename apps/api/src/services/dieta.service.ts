import { Alimento } from '../models/Alimento.model';
import { Comida, IComida } from '../models/Comida.model';
import { AppError } from '../utils/AppError';
import { escalarMacrosPorGramos, sumarMacros, MACROS_EN_CERO, IMacrosBase } from '../utils/macros';
import { obtenerMetaParaUsuario } from './perfilMacros.service';
import type { IComidaDelPlan, IDiaPlan, TipoComidaPlan } from '../models/PlanDieta.model';

/**
 * dieta.service.ts
 * ----------------
 * Lógica de negocio de Dieta + Lista de compras.
 *
 * `agregarCompras` y `construirPlanSugerido` son funciones PURAS (sin
 * acceso a Mongo) para que se puedan probar sin base de datos; solo
 * `sugerirPlanParaUsuario` toca la BD. La sugerencia es determinista
 * (rotación del catálogo): no usa Gemini.
 */

export interface ICompra {
  alimentoId: string;
  nombre: string;
  categoria: string;
  totalG: number;
}

/** Orden de las comidas dentro de cada día del plan sugerido. */
const TIPOS_EN_ORDEN: TipoComidaPlan[] = ['desayuno', 'comida', 'cena', 'snack'];

/**
 * Suma los gramos por alimento de toda la semana del plan.
 *
 * - Entradas con alimentoId suman su cantidadG (solo si es > 0).
 * - Entradas con comidaId suman ingrediente.cantidadG × porciones por
 *   cada ingrediente de esa Comida (porciones default 1). Si la comidaId
 *   no está en `comidasPorId` se ignora esa entrada (el PUT /plan ya
 *   valida que existan, así que en la práctica no ocurre).
 * - Entradas con solo nombreLibre se IGNORAN: son texto libre ("comida
 *   fuera de casa", "lo que haya en la nevera") sin alimento del
 *   catálogo al que asignar gramos, así que no hay nada que comprar
 *   de forma determinista por ellas.
 *
 * `alimentosPorId` es opcional y solo aporta nombre/categoría para la
 * respuesta; sin él, nombre = alimentoId y categoria = '' (la suma de
 * gramos no depende del catálogo). El controlador pasa el mapa real
 * para que GET /compras devuelva nombres legibles.
 */
export function agregarCompras(
  dias: IDiaPlan[],
  comidasPorId: Map<string, IComida>,
  alimentosPorId?: Map<string, { nombre: string; categoria: string }>
): ICompra[] {
  const totales = new Map<string, number>();

  const sumar = (alimentoId: string, gramos: number): void => {
    if (!alimentoId || !(gramos > 0)) return;
    totales.set(alimentoId, (totales.get(alimentoId) ?? 0) + gramos);
  };

  for (const dia of dias) {
    for (const comida of dia.comidas ?? []) {
      if (comida.alimentoId) {
        sumar(comida.alimentoId, comida.cantidadG ?? 0);
      } else if (comida.comidaId) {
        const catalogo = comidasPorId.get(comida.comidaId);
        if (!catalogo) continue;
        const porciones = comida.porciones ?? 1;
        for (const ingrediente of catalogo.ingredientes ?? []) {
          sumar(ingrediente.alimentoId, ingrediente.cantidadG * porciones);
        }
      }
      // Solo nombreLibre: se ignora (ver comentario arriba).
    }
  }

  return [...totales.entries()]
    .map(([alimentoId, totalG]) => {
      const info = alimentosPorId?.get(alimentoId);
      return {
        alimentoId,
        nombre: info?.nombre ?? alimentoId,
        categoria: info?.categoria ?? '',
        totalG: Math.round(totalG * 10) / 10
      };
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

/**
 * Arma 7 días (0 = lunes … 6 = domingo) rotando las comidas del catálogo
 * por tipo. La rotación es round-robin por día, así que con 2 o más
 * opciones de un tipo la misma comida nunca se repite dos días seguidos;
 * con una sola opción se repite porque no hay alternativa. Si un tipo
 * no tiene comidas en el catálogo, esa comida se omite ese día (no falla).
 * El snack se incluye solo si hay snacks en el catálogo.
 */
export function construirPlanSugerido(comidasPorTipo: Record<string, IComida[]>): IDiaPlan[] {
  const porTipo = new Map<TipoComidaPlan, IComida[]>();
  for (const tipo of TIPOS_EN_ORDEN) {
    const lista = comidasPorTipo[tipo] ?? [];
    if (lista.length > 0) porTipo.set(tipo, lista);
  }

  const dias: IDiaPlan[] = [];
  for (let dia = 0; dia < 7; dia++) {
    const comidas: IComidaDelPlan[] = [];
    for (const tipo of TIPOS_EN_ORDEN) {
      const lista = porTipo.get(tipo);
      if (!lista) continue;
      let elegida = lista[dia % lista.length];
      // Sin repetir la misma comida dos días seguidos si hay alternativas.
      const ayer = dias[dia - 1]?.comidas.find((c) => c.tipo === tipo);
      if (ayer?.comidaId === elegida.comidaId && lista.length > 1) {
        elegida = lista[(dia + 1) % lista.length];
      }
      comidas.push({ tipo, comidaId: elegida.comidaId, porciones: 1 });
    }
    dias.push({ dia, comidas });
  }
  return dias;
}

function agruparComidasPorTipo(comidas: IComida[]): Record<string, IComida[]> {
  const agrupadas: Record<string, IComida[]> = {};
  for (const comida of comidas) {
    const tipo = (comida.tipo ?? '').toLowerCase().trim();
    if (!TIPOS_EN_ORDEN.includes(tipo as TipoComidaPlan)) continue;
    (agrupadas[tipo] ??= []).push(comida);
  }
  return agrupadas;
}

/**
 * Plan sugerido para un usuario: meta vigente (personal o general) +
 * rotación determinista del catálogo de Comida + totales de macros por
 * día calculados desde Alimento. NO guarda nada: la web hace PUT /plan
 * si el usuario acepta la sugerencia.
 */
export async function sugerirPlanParaUsuario(userId: string): Promise<{
  plan: { dias: IDiaPlan[] };
  meta: IMacrosBase;
  metaOrigen: 'personal' | 'general';
  totalesPorDia: { dia: number; totales: IMacrosBase }[];
}> {
  const { meta, metaOrigen } = await obtenerMetaParaUsuario(userId);

  const comidas = await Comida.find();
  if (comidas.length === 0) {
    throw new AppError(404, 'No hay comidas en el catálogo para sugerir un plan');
  }

  const dias = construirPlanSugerido(agruparComidasPorTipo(comidas));

  const comidasPorId = new Map(comidas.map((c) => [c.comidaId, c]));
  const alimentos = await Alimento.find().lean();
  const alimentosPorId = new Map(alimentos.map((a) => [a.alimentoId, a]));

  const totalesPorDia = dias.map(({ dia, comidas: comidasDelDia }) => {
    let totales = MACROS_EN_CERO;
    for (const entrada of comidasDelDia) {
      if (!entrada.comidaId) continue;
      const comida = comidasPorId.get(entrada.comidaId);
      if (!comida) continue;
      const porciones = entrada.porciones ?? 1;
      for (const ingrediente of comida.ingredientes ?? []) {
        const alimento = alimentosPorId.get(ingrediente.alimentoId);
        if (!alimento) continue; // ingrediente fuera del catálogo: no rompe la sugerencia
        totales = sumarMacros(
          totales,
          escalarMacrosPorGramos(alimento.macrosPor100g, ingrediente.cantidadG * porciones)
        );
      }
    }
    return { dia, totales };
  });

  return { plan: { dias }, meta, metaOrigen, totalesPorDia };
}
