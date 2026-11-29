import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { MacroLog } from '../models/MacroLog.model';
import { WorkoutLog } from '../models/WorkoutLog.model';
import { parsearFecha, fechaDeHoyISO } from '../services/macroLog.service';
import {
  construirCsvHistorial,
  DiaHistorial
} from '../services/historialExport.service';
import { MACROS_EN_CERO } from '../utils/macros';

const MS_POR_DIA = 24 * 60 * 60 * 1000;

function fechaAISO(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

/** Lista de fechas YYYY-MM-DD desde `desde` hasta `hasta`, ambas incluidas. */
function diasDelRango(desde: Date, hasta: Date): string[] {
  const dias: string[] = [];
  for (let t = desde.getTime(); t <= hasta.getTime(); t += MS_POR_DIA) {
    dias.push(fechaAISO(new Date(t)));
  }
  return dias;
}

export const exportarHistorial = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const { formato, desde, hasta } = req.query as {
    formato?: string;
    desde?: string;
    hasta?: string;
  };

  if (formato !== undefined && formato !== 'csv') {
    throw new AppError(400, `Formato no soportado: "${formato}". Solo "csv".`);
  }

  const hastaFecha = hasta ? parsearFecha(hasta) : parsearFecha(fechaDeHoyISO());
  const desdeFecha = desde
    ? parsearFecha(desde)
    : new Date(hastaFecha.getTime() - 30 * MS_POR_DIA);

  if (desdeFecha > hastaFecha) {
    throw new AppError(400, 'El parámetro "desde" no puede ser posterior a "hasta"');
  }

  const [macroLogs, workoutLogs] = await Promise.all([
    MacroLog.find({
      userId,
      fecha: { $gte: desdeFecha, $lte: hastaFecha }
    }).lean(),
    WorkoutLog.find({
      userId,
      fecha: { $gte: desdeFecha, $lte: hastaFecha }
    }).lean()
  ]);

  const macrosPorFecha = new Map<string, typeof MACROS_EN_CERO>();
  for (const log of macroLogs) {
    macrosPorFecha.set(fechaAISO(log.fecha), log.totalesConsumidos);
  }

  const entrenamientosPorFecha = new Map<string, { entrenamientos: number; series: number }>();
  for (const log of workoutLogs) {
    const clave = fechaAISO(log.fecha);
    const seriesDelDia = log.ejerciciosRegistrados.reduce(
      (total, ejercicio) => total + ejercicio.series.length,
      0
    );
    const acumulado = entrenamientosPorFecha.get(clave) ?? { entrenamientos: 0, series: 0 };
    acumulado.entrenamientos += 1;
    acumulado.series += seriesDelDia;
    entrenamientosPorFecha.set(clave, acumulado);
  }

  const dias: DiaHistorial[] = diasDelRango(desdeFecha, hastaFecha).map((fecha) => {
    const macros = macrosPorFecha.get(fecha) ?? MACROS_EN_CERO;
    const entrenamientos = entrenamientosPorFecha.get(fecha) ?? {
      entrenamientos: 0,
      series: 0
    };
    return {
      fecha,
      calorias: macros.calorias,
      proteinaG: macros.proteinaG,
      carbohidratosG: macros.carbohidratosG,
      grasasG: macros.grasasG,
      fibraG: macros.fibraG,
      entrenamientos: entrenamientos.entrenamientos,
      series: entrenamientos.series
    };
  });

  const csv = construirCsvHistorial(dias);
  const nombreArchivo = `recomp-historial-${fechaAISO(desdeFecha)}_${fechaAISO(hastaFecha)}.csv`;

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
  res.send(csv);
});
