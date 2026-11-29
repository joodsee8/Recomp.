import { apiRequest } from './apiClient';
import type { AguaHoy } from '../types/api';

export function obtenerHoy(): Promise<AguaHoy> {
  return apiRequest<AguaHoy>('/agua/hoy');
}

export function sumarAgua(ml: number): Promise<AguaHoy> {
  return apiRequest<AguaHoy>('/agua', { method: 'POST', body: { ml } });
}
