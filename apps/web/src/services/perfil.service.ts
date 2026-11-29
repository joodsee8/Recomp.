import { apiRequest } from './apiClient';
import type { Perfil, RespuestaPerfil } from '../types/api';

export function obtenerPerfil(): Promise<RespuestaPerfil> {
  return apiRequest<RespuestaPerfil>('/auth/perfil');
}

export function actualizarPerfil(perfil: Perfil): Promise<RespuestaPerfil> {
  return apiRequest<RespuestaPerfil>('/auth/perfil', { method: 'PUT', body: perfil });
}
