import { apiRequest } from './apiClient';
import type { ComidaResumen } from '../types/api';

export function listarComidas(): Promise<{ comidas: ComidaResumen[] }> {
  return apiRequest<{ comidas: ComidaResumen[] }>('/comidas');
}
