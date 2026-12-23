import { apiRequest } from './apiClient';
import type { EstadoJuego, RespuestaCaja } from '../types/api';

export function sincronizar(): Promise<EstadoJuego> {
  return apiRequest<EstadoJuego>('/juego/sincronizar', { method: 'POST', body: {} });
}

export function abrirCaja(): Promise<RespuestaCaja> {
  return apiRequest<RespuestaCaja>('/juego/caja', { method: 'POST', body: {} });
}
