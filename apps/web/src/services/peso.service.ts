import { apiRequest } from './apiClient';
import type { PesoRegistro, TendenciaPeso } from '../types/api';

export function registrarPeso(pesoKg: number, fecha?: string): Promise<{ registro: PesoRegistro }> {
  return apiRequest<{ registro: PesoRegistro }>('/peso', {
    method: 'POST',
    body: fecha ? { fecha, pesoKg } : { pesoKg }
  });
}

export function obtenerPesos(
  desde?: string,
  hasta?: string
): Promise<{ registros: PesoRegistro[]; tendencia: TendenciaPeso }> {
  const params = new URLSearchParams();
  if (desde) params.set('desde', desde);
  if (hasta) params.set('hasta', hasta);
  const query = params.toString();
  return apiRequest<{ registros: PesoRegistro[]; tendencia: TendenciaPeso }>(
    query ? `/peso?${query}` : '/peso'
  );
}
