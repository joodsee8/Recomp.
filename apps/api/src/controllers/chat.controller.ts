import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { responderMensaje } from '../services/chat.service';
import type { AccionOpcionChat } from '../services/chatRespuestas.service';

function validarAccion(valor: unknown): AccionOpcionChat | undefined {
  if (!valor || typeof valor !== 'object') return undefined;
  const a = valor as Record<string, unknown>;
  if (typeof a.alimentoId !== 'string' || !a.alimentoId.trim()) return undefined;
  if (a.tipo === 'preguntar_cantidad') {
    return { tipo: 'preguntar_cantidad', alimentoId: a.alimentoId };
  }
  if (a.tipo === 'registrar_alimento' && typeof a.cantidadG === 'number' && a.cantidadG > 0) {
    return {
      tipo: 'registrar_alimento',
      alimentoId: a.alimentoId,
      cantidadG: a.cantidadG,
      etiquetaCantidad: typeof a.etiquetaCantidad === 'string' ? a.etiquetaCantidad.slice(0, 60) : undefined
    };
  }
  return undefined;
}

export const enviarMensaje = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const { mensaje, historial, accion } = req.body as {
    mensaje?: string;
    historial?: { autor: 'usuario' | 'ia'; texto: string }[];
    accion?: unknown;
  };

  if (!mensaje || !mensaje.trim()) {
    throw new AppError(400, 'mensaje es requerido');
  }

  const respuesta = await responderMensaje(userId, mensaje.trim(), historial ?? [], validarAccion(accion));

  res.json(respuesta);
});
