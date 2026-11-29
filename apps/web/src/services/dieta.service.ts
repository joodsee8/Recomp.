import { apiRequest } from './apiClient';
import type { DiaPlan, ItemCompra, Macros, PlanDieta } from '../types/api';

export function obtenerPlan(): Promise<{ plan: PlanDieta | null }> {
  return apiRequest<{ plan: PlanDieta | null }>('/dieta/plan');
}

export function guardarPlan(dias: DiaPlan[]): Promise<{ plan: PlanDieta }> {
  return apiRequest<{ plan: PlanDieta }>('/dieta/plan', { method: 'PUT', body: { dias } });
}

export function obtenerCompras(): Promise<{ compras: ItemCompra[] }> {
  return apiRequest<{ compras: ItemCompra[] }>('/dieta/compras');
}

export interface RespuestaSugerencia {
  plan: PlanDieta;
  meta: Macros;
  totalesPorDia: { dia: number; totales: Macros }[];
}

/** El plan sugerido NO se guarda: la web hace PUT solo si el usuario acepta. */
export function sugerirPlan(): Promise<RespuestaSugerencia> {
  return apiRequest<RespuestaSugerencia>('/dieta/sugerir', { method: 'POST', body: {} });
}
