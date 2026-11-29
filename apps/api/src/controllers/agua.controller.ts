import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { AguaLog } from '../models/AguaLog.model';
import { User } from '../models/User.model';
import { parsearFecha, fechaDeHoyISO } from '../services/macroLog.service';
import { metaAguaMl, resumenAgua } from '../services/agua.service';

const ML_MAX_POR_LLAMADA = 2000;

function fechaAISO(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

async function obtenerMetaParaUsuario(userId: string): Promise<number> {
  const usuario = await User.findById(userId).select('perfil.pesoKg').lean();
  return metaAguaMl(usuario?.perfil?.pesoKg);
}

export const registrarAgua = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const { ml } = req.body as { ml?: number };

  if (typeof ml !== 'number' || !Number.isInteger(ml) || ml <= 0 || ml > ML_MAX_POR_LLAMADA) {
    throw new AppError(400, `ml es requerido y debe ser un entero entre 1 y ${ML_MAX_POR_LLAMADA}`);
  }

  const hoy = parsearFecha(fechaDeHoyISO());

  // Cada registro SUMA al total del día, no lo reemplaza.
  const registro = await AguaLog.findOneAndUpdate(
    { userId, fecha: hoy },
    { $inc: { ml } },
    { new: true, upsert: true }
  );

  const metaMl = await obtenerMetaParaUsuario(userId);

  res.status(201).json({
    fecha: fechaAISO(hoy),
    ...resumenAgua(registro.ml, metaMl)
  });
});

export const obtenerAguaDeHoy = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const hoy = parsearFecha(fechaDeHoyISO());

  const registro = await AguaLog.findOne({ userId, fecha: hoy }).lean();
  const metaMl = await obtenerMetaParaUsuario(userId);

  res.json({
    fecha: fechaAISO(hoy),
    ...resumenAgua(registro?.ml ?? 0, metaMl)
  });
});
