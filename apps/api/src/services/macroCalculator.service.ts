import { readFile } from 'node:fs/promises';
import path from 'node:path';

export interface MacrosBase {
  calorias: number;
  proteinaG: number;
  carbohidratosG: number;
  grasasG: number;
  fibraG: number;
}

/**
 * macroCalculator.service.ts
 * ---------------------------
 * Solo queda la META GENERAL (fallback): la que se calculó a mano para una
 * persona concreta (88 kg, 175 cm, 20 años — ver `_calculadoPara` en
 * dieta.json) y que se usa cuando el usuario todavía no completó su perfil.
 * Con perfil completo, la meta personal la calcula perfilMacros.service.ts
 * (misma fórmula: Mifflin-St Jeor × actividad, proteína 2.2 g/kg, grasa
 * 25% de kcal).
 *
 * El catálogo de alimentos YA NO vive acá: la única fuente de verdad es la
 * colección `Alimento` en Mongo (sembrada desde dieta.json con
 * `npm run seed:dieta`). Antes este archivo también leía dieta.json para
 * calcular consumos; ese código murió porque macroLog.service.ts ya resuelve
 * todo contra Mongo y el archivo solo se usaba para la meta.
 */

let metaCaloricaCache: MacrosBase | null = null;

const RUTA_DIETA_JSON = path.join(__dirname, '..', '..', 'data', 'dieta.json');

export async function obtenerMetaCaloricaVigente(): Promise<MacrosBase> {
  if (metaCaloricaCache) return metaCaloricaCache;

  const contenidoRaw = await readFile(RUTA_DIETA_JSON, 'utf-8');
  const dieta = JSON.parse(contenidoRaw) as { metaCalorica: MacrosBase };

  metaCaloricaCache = {
    calorias: dieta.metaCalorica.calorias,
    proteinaG: dieta.metaCalorica.proteinaG,
    carbohidratosG: dieta.metaCalorica.carbohidratosG,
    grasasG: dieta.metaCalorica.grasasG,
    fibraG: dieta.metaCalorica.fibraG
  };

  return metaCaloricaCache;
}
