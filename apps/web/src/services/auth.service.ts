import { apiRequest } from './apiClient';
import type { RespuestaAuth, RespuestaPerfil } from '../types/api';

export function registrar(email: string, password: string, nombre: string): Promise<RespuestaAuth> {
  return apiRequest<RespuestaAuth>('/auth/registro', { method: 'POST', body: { email, password, nombre } });
}

export function iniciarSesion(email: string, password: string): Promise<RespuestaAuth> {
  return apiRequest<RespuestaAuth>('/auth/login', { method: 'POST', body: { email, password } });
}

export function obtenerPerfil(): Promise<RespuestaPerfil> {
  return apiRequest<RespuestaPerfil>('/auth/perfil');
}
