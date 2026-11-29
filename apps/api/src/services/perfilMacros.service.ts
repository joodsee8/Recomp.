import { User } from '../models/User.model';
import type { IPerfil, NivelActividad, Objetivo } from '../models/User.model';
import type { IMacrosBase } from '../utils/macros';
import { obtenerMetaCaloricaVigente } from './macroCalculator.service';

/**
 * perfilMacros.service.ts
 * ------------------------
 * Meta calórica PERSONAL a partir del perfil del usuario.
 *
 * Fórmula (la misma que se usó para calcular la meta general de dieta.json,
 * y por eso los números coinciden con ella cuando se mete ese perfil):
 *   TMB = Mifflin-St Jeor (10·peso + 6.25·altura − 5·edad + 5 hombre / −161 mujer)
 *   TDEE = TMB × factor de actividad
 *   kcal objetivo = TDEE × ajuste del objetivo
 *   proteína = 2.2 g/kg · grasa = 25% de las kcal · carbos = resto · fibra = 14 g/1000 kcal
 *
 * Referencia: perfil 88 kg / 175 cm / 20 años / hombre / moderado (1.55) /
 * recomposición da ≈ 2621 kcal, 194 g proteína, 73 g grasa, 298 g carbos.
 * La meta general guardada es 2550 / 195 / 70 / 285: misma fórmula, pero
 * calculada con 12% de déficit (aquí recomposición usa 10%).
 */

export type MetaOrigen = 'personal' | 'general';

export const FACTORES_ACTIVIDAD: Record<NivelActividad, number> = {
  sedentario: 1.2,
  ligero: 1.375,
  moderado: 1.55,
  activo: 1.725,
  muy_activo: 1.9
};

export const AJUSTE_OBJETIVO: Record<Objetivo, number> = {
  recomposicion: 0.9,
  bajar: 0.85,
  subir: 1.1,
  mantener: 1.0
};

const PROTEINA_G_POR_KG = 2.2;
const GRASA_PCT_KCAL = 0.25;
const FIBRA_G_POR_1000_KCAL = 14;

export const ETIQUETAS_ACTIVIDAD: Record<NivelActividad, string> = {
  sedentario: 'Sedentario (poco o nada de ejercicio)',
  ligero: 'Ligero (1–3 días/semana)',
  moderado: 'Moderado (3–5 días/semana)',
  activo: 'Activo (6–7 días/semana)',
  muy_activo: 'Muy activo (2 veces al día o trabajo físico)'
};

export const ETIQUETAS_OBJETIVO: Record<Objetivo, string> = {
  recomposicion: 'Recomposición (bajar grasa y ganar músculo)',
  bajar: 'Bajar de peso',
  subir: 'Subir de peso (volumen)',
  mantener: 'Mantener'
};

export function perfilCompleto(perfil?: IPerfil | null): perfil is Required<IPerfil> {
  return Boolean(
    perfil &&
      perfil.pesoKg !== undefined &&
      perfil.alturaCm !== undefined &&
      perfil.edad !== undefined &&
      perfil.sexo !== undefined &&
      perfil.nivelActividad !== undefined &&
      perfil.objetivo !== undefined
  );
}

export function calcularTMB(perfil: Required<IPerfil>): number {
  const base = 10 * perfil.pesoKg + 6.25 * perfil.alturaCm - 5 * perfil.edad;
  return perfil.sexo === 'hombre' ? base + 5 : base - 161;
}

export function calcularMeta(perfil: Required<IPerfil>): IMacrosBase {
  const tdee = calcularTMB(perfil) * FACTORES_ACTIVIDAD[perfil.nivelActividad];
  const calorias = Math.round(tdee * AJUSTE_OBJETIVO[perfil.objetivo]);
  const proteinaG = Math.round(PROTEINA_G_POR_KG * perfil.pesoKg * 10) / 10;
  const grasasG = Math.round(((calorias * GRASA_PCT_KCAL) / 9) * 10) / 10;
  const carbohidratosG = Math.round(((calorias - proteinaG * 4 - grasasG * 9) / 4) * 10) / 10;
  const fibraG = Math.round((calorias / 1000) * FIBRA_G_POR_1000_KCAL);
  return { calorias, proteinaG, carbohidratosG, grasasG, fibraG };
}

/** Valida solo los campos presentes (el perfil se puede guardar incompleto). */
export function validarCamposPerfil(input: Record<string, unknown>): string[] {
  const errores: string[] = [];

  const numero = (clave: string, min: number, max: number, etiqueta: string): void => {
    if (input[clave] === undefined || input[clave] === null || input[clave] === '') return;
    const valor = Number(input[clave]);
    if (!Number.isFinite(valor) || valor < min || valor > max) {
      errores.push(`${etiqueta} debe ser un número entre ${min} y ${max}`);
    }
  };

  numero('pesoKg', 30, 300, 'El peso');
  numero('alturaCm', 120, 230, 'La altura');
  numero('edad', 14, 90, 'La edad');

  const enLista = (clave: string, validos: string[], etiqueta: string): void => {
    if (input[clave] === undefined || input[clave] === null || input[clave] === '') return;
    if (typeof input[clave] !== 'string' || !validos.includes(input[clave] as string)) {
      errores.push(`${etiqueta} no es válido (valores: ${validos.join(', ')})`);
    }
  };

  enLista('sexo', ['hombre', 'mujer'], 'El sexo');
  enLista('nivelActividad', Object.keys(FACTORES_ACTIVIDAD), 'El nivel de actividad');
  enLista('objetivo', Object.keys(AJUSTE_OBJETIVO), 'El objetivo');

  return errores;
}

/** Toma solo los campos conocidos del body, con sus tipos correctos. */
export function normalizarPerfil(input: Record<string, unknown>): IPerfil {
  const perfil: IPerfil = {};

  const numero = (clave: 'pesoKg' | 'alturaCm' | 'edad'): number | undefined => {
    if (input[clave] === undefined || input[clave] === null || input[clave] === '') return undefined;
    const valor = Number(input[clave]);
    return Number.isFinite(valor) ? valor : undefined;
  };

  const texto = (clave: 'sexo' | 'nivelActividad' | 'objetivo'): string | undefined => {
    if (typeof input[clave] !== 'string' || input[clave] === '') return undefined;
    return input[clave] as string;
  };

  const pesoKg = numero('pesoKg');
  if (pesoKg !== undefined) perfil.pesoKg = pesoKg;
  const alturaCm = numero('alturaCm');
  if (alturaCm !== undefined) perfil.alturaCm = alturaCm;
  const edad = numero('edad');
  if (edad !== undefined) perfil.edad = edad;
  const sexo = texto('sexo');
  if (sexo === 'hombre' || sexo === 'mujer') perfil.sexo = sexo;
  const nivelActividad = texto('nivelActividad');
  if (nivelActividad && nivelActividad in FACTORES_ACTIVIDAD) {
    perfil.nivelActividad = nivelActividad as NivelActividad;
  }
  const objetivo = texto('objetivo');
  if (objetivo && objetivo in AJUSTE_OBJETIVO) {
    perfil.objetivo = objetivo as Objetivo;
  }

  return perfil;
}

/**
 * Meta vigente para un usuario: personal si su perfil está completo, si no
 * la general de dieta.json. La macroLog la "congela" por día en
 * metaDelDia, así que cambiar el perfil no reescribe el historial.
 */
export async function obtenerMetaParaUsuario(
  userId: string
): Promise<{ meta: IMacrosBase; metaOrigen: MetaOrigen }> {
  const usuario = await User.findById(userId).select('perfil').lean();
  if (usuario?.perfil && perfilCompleto(usuario.perfil)) {
    return { meta: calcularMeta(usuario.perfil), metaOrigen: 'personal' };
  }
  return { meta: await obtenerMetaCaloricaVigente(), metaOrigen: 'general' };
}
