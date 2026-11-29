import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { PesoLog } from '../models/PesoLog.model';
import { parsearFecha, fechaDeHoyISO } from '../services/macroLog.service';
import { resumenTendencia } from '../services/peso.service';

const MS_POR_DIA = 24 * 60 * 60 * 1000;

function fechaAISO(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

function serializarRegistro(registro: { fecha: Date; pesoKg: number }) {
  return { fecha: fechaAISO(registro.fecha), pesoKg: registro.pesoKg };
}

export const registrarPeso = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const { fecha, pesoKg } = req.body as { fecha?: string; pesoKg?: number };

  if (typeof pesoKg !== 'number' || !Number.isFinite(pesoKg) || pesoKg < 30 || pesoKg > 300) {
    throw new AppError(400, 'pesoKg es requerido y debe estar entre 30 y 300');
  }

  const fechaRegistro = fecha ? parsearFecha(fecha) : parsearFecha(fechaDeHoyISO());

  // Un solo registro por día: registrar dos veces el mismo día actualiza
  // el peso, no crea un segundo registro.
  const registro = await PesoLog.findOneAndUpdate(
    { userId, fecha: fechaRegistro },
    { $set: { pesoKg } },
    { new: true, upsert: true }
  );

  res.status(201).json({ registro: serializarRegistro(registro) });
});

export const listarPeso = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const { desde, hasta } = req.query as { desde?: string; hasta?: string };

  const hastaFecha = hasta ? parsearFecha(hasta) : parsearFecha(fechaDeHoyISO());
  const desdeFecha = desde
    ? parsearFecha(desde)
    : new Date(hastaFecha.getTime() - 90 * MS_POR_DIA);

  if (desdeFecha > hastaFecha) {
    throw new AppError(400, 'El parámetro "desde" no puede ser posterior a "hasta"');
  }

  const registros = await PesoLog.find({
    userId,
    fecha: { $gte: desdeFecha, $lte: hastaFecha }
  })
    .sort({ fecha: 1 })
    .lean();

  const registrosSerializados = registros.map(serializarRegistro);
  const tendencia = resumenTendencia(registrosSerializados);

  res.json({ registros: registrosSerializados, tendencia });
});
