import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { JuegoEstado } from '../models/JuegoEstado.model';
import { WorkoutLog } from '../models/WorkoutLog.model';
import { MacroLog } from '../models/MacroLog.model';
import { AguaLog } from '../models/AguaLog.model';
import { PesoLog } from '../models/PesoLog.model';
import { User } from '../models/User.model';
import { parsearFecha, fechaDeHoyISO } from '../services/macroLog.service';
import { metaAguaMl } from '../services/agua.service';
import {
  nivelDesdeXp,
  premiosDelDia,
  misionesDelDia,
  calcularRacha,
  jefeDeLaSemana,
  inicioSemana,
  tirarCaja,
  type MetricasDia,
  type PremioXp
} from '../services/juego.service';

function iso(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

async function metricasDeHoy(userId: string, hoyISO: string): Promise<MetricasDia> {
  const hoy = parsearFecha(hoyISO);
  const [sesiones, macro, agua, peso, usuario] = await Promise.all([
    WorkoutLog.find({ userId, fecha: hoy }).lean(),
    MacroLog.findOne({ userId, fecha: hoy }).lean(),
    AguaLog.findOne({ userId, fecha: hoy }).lean(),
    PesoLog.findOne({ userId, fecha: hoy }).lean(),
    User.findById(userId).select('perfil.pesoKg').lean()
  ]);
  let series = 0;
  let prs = 0;
  for (const s of sesiones) {
    for (const ej of s.ejerciciosRegistrados) {
      for (const serie of ej.series) {
        if (serie.completada) series++;
        if (serie.esRecordPersonal) prs++;
      }
    }
  }
  return {
    seriesCompletadas: series,
    recordsPersonales: prs,
    entrenoHoy: sesiones.length > 0,
    alimentosRegistrados: macro?.alimentosConsumidos.length ?? 0,
    proteinaG: macro?.totalesConsumidos.proteinaG ?? 0,
    metaProteinaG: macro?.metaDelDia.proteinaG ?? 0,
    aguaMl: agua?.ml ?? 0,
    metaAguaMl: metaAguaMl(usuario?.perfil?.pesoKg),
    pesoRegistrado: Boolean(peso)
  };
}

async function diasActivos(userId: string, hoyISO: string): Promise<Set<string>> {
  const desde = new Date(`${hoyISO}T00:00:00.000Z`);
  desde.setUTCDate(desde.getUTCDate() - 120);
  const [sesiones, macros, aguas, pesos] = await Promise.all([
    WorkoutLog.find({ userId, fecha: { $gte: desde } }).select('fecha').lean(),
    MacroLog.find({ userId, fecha: { $gte: desde } }).select('fecha').lean(),
    AguaLog.find({ userId, fecha: { $gte: desde } }).select('fecha').lean(),
    PesoLog.find({ userId, fecha: { $gte: desde } }).select('fecha').lean()
  ]);
  const dias = new Set<string>();
  for (const r of [...sesiones, ...macros, ...aguas, ...pesos]) dias.add(iso(r.fecha));
  return dias;
}

async function jefeActual(userId: string, hoyISO: string) {
  const semana = inicioSemana(hoyISO);
  const desde = parsearFecha(semana);
  const hasta = new Date(desde);
  hasta.setUTCDate(hasta.getUTCDate() + 7);
  const sesiones = await WorkoutLog.find({ userId, fecha: { $gte: desde, $lt: hasta } }).lean();
  let series = 0;
  for (const s of sesiones) {
    for (const ej of s.ejerciciosRegistrados) {
      series += ej.series.filter((x) => x.completada).length;
    }
  }
  return { semana, jefe: jefeDeLaSemana(semana, sesiones.length, series), entrenamientos: sesiones.length, seriesSemana: series };
}

async function obtenerEstado(userId: string) {
  return JuegoEstado.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId } },
    { new: true, upsert: true }
  );
}

async function construirRespuesta(userId: string, eventosNuevos: PremioXp[], nivelAnterior: number) {
  const hoyISO = fechaDeHoyISO();
  const [estado, metricas, dias, jefeInfo] = await Promise.all([
    obtenerEstado(userId),
    metricasDeHoy(userId, hoyISO),
    diasActivos(userId, hoyISO),
    jefeActual(userId, hoyISO)
  ]);
  const nivel = nivelDesdeXp(estado.xpTotal);
  const racha = calcularRacha(dias, hoyISO, estado.escudosExtra);
  return {
    xpTotal: estado.xpTotal,
    nivel: nivel.nivel,
    titulo: estado.tituloActual ?? nivel.titulo,
    titulos: estado.titulos,
    xpEnNivel: nivel.xpEnNivel,
    xpSiguienteNivel: nivel.xpSiguienteNivel,
    porcentajeNivel: nivel.porcentaje,
    racha: racha.racha,
    escudosDisponibles: racha.escudosDisponibles,
    misiones: misionesDelDia(hoyISO, metricas),
    jefe: { ...jefeInfo.jefe, entrenamientos: jefeInfo.entrenamientos, seriesSemana: jefeInfo.seriesSemana },
    cajaDisponible: metricas.entrenoHoy && !estado.cajasAbiertas.includes(hoyISO),
    eventosNuevos,
    subioDeNivel: nivel.nivel > nivelAnterior
  };
}

export const sincronizarJuego = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const hoyISO = fechaDeHoyISO();
  const estado = await obtenerEstado(userId);
  const nivelAnterior = nivelDesdeXp(estado.xpTotal).nivel;
  const metricas = await metricasDeHoy(userId, hoyISO);
  const jefeInfo = await jefeActual(userId, hoyISO);

  const candidatos = premiosDelDia(hoyISO, metricas);
  for (const mision of misionesDelDia(hoyISO, metricas)) {
    if (mision.completada) {
      candidatos.push({ clave: `mision:${hoyISO}:${mision.id}`, xp: mision.xp, etiqueta: `Misión: ${mision.etiqueta}` });
    }
  }
  if (jefeInfo.jefe.derrotado) {
    candidatos.push({ clave: `jefe:${jefeInfo.semana}`, xp: jefeInfo.jefe.xpRecompensa, etiqueta: `Jefe derrotado: ${jefeInfo.jefe.nombre}` });
  }

  const yaCobradas = new Set(estado.clavesXp);
  const nuevos = candidatos.filter((p) => !yaCobradas.has(p.clave));
  if (nuevos.length > 0) {
    estado.xpTotal += nuevos.reduce((suma, p) => suma + p.xp, 0);
    estado.clavesXp.push(...nuevos.map((p) => p.clave));
    await estado.save();
  }

  res.json(await construirRespuesta(userId, nuevos, nivelAnterior));
});

export const abrirCaja = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const hoyISO = fechaDeHoyISO();
  const estado = await obtenerEstado(userId);
  const nivelAnterior = nivelDesdeXp(estado.xpTotal).nivel;
  const metricas = await metricasDeHoy(userId, hoyISO);

  if (!metricas.entrenoHoy) throw new AppError(400, 'La caja se desbloquea entrenando hoy');
  if (estado.cajasAbiertas.includes(hoyISO)) throw new AppError(409, 'La caja de hoy ya se abrió');

  const premio = tirarCaja();
  estado.cajasAbiertas.push(hoyISO);
  estado.xpTotal += premio.xp;
  estado.clavesXp.push(`caja:${hoyISO}`);
  if (premio.tipo === 'escudo') estado.escudosExtra += 1;
  if (premio.tipo === 'titulo' && premio.titulo) {
    if (!estado.titulos.includes(premio.titulo)) estado.titulos.push(premio.titulo);
    estado.tituloActual = premio.titulo;
  }
  await estado.save();

  const respuesta = await construirRespuesta(userId, [], nivelAnterior);
  res.json({ ...respuesta, premioCaja: premio });
});
