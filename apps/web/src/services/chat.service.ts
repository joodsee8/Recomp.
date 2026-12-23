import { apiRequest } from './apiClient';
import type { AccionOpcionChat, MensajeChatBody, RespuestaChat } from '../types/api';

export function enviarMensaje(
  mensaje: string,
  historial: MensajeChatBody[],
  accion?: AccionOpcionChat
): Promise<RespuestaChat> {
  return apiRequest('/chat', { method: 'POST', body: { mensaje, historial, accion } });
}
