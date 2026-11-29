import { apiRequest } from './apiClient';
import type { AlimentoCatalogo, Macros } from '../types/api';

export function buscarAlimentos(q: string): Promise<{ alimentos: AlimentoCatalogo[] }> {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  return apiRequest(`/alimentos?${params.toString()}`);
}

export interface NuevoAlimento {
  nombre: string;
  categoria: string;
  marca?: string;
  macrosPor100g: Macros;
  porcionComunG?: number;
  porcionComunNombre?: string;
}

export function crearAlimento(datos: NuevoAlimento): Promise<{ alimento: AlimentoCatalogo }> {
  return apiRequest<{ alimento: AlimentoCatalogo }>('/alimentos', { method: 'POST', body: datos });
}
