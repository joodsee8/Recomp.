/**
 * historialExport.service.ts
 * ---------------------------
 * Construcción pura del CSV de historial: recibe los días ya agregados
 * (macros desde MacroLog + entrenamientos desde WorkoutLog) y devuelve
 * el texto CSV. Sin acceso a Mongo, para que sea testeable sin base
 * de datos.
 */

export interface DiaHistorial {
  fecha: string;
  calorias: number;
  proteinaG: number;
  carbohidratosG: number;
  grasasG: number;
  fibraG: number;
  entrenamientos: number;
  series: number;
}

export const CABECERA_CSV_HISTORIAL =
  'fecha,calorias_kcal,proteina_g,carbohidratos_g,grasas_g,fibra_g,entrenamientos,series';

export function construirCsvHistorial(dias: DiaHistorial[]): string {
  const filas = dias.map((dia) =>
    [
      dia.fecha,
      dia.calorias,
      dia.proteinaG,
      dia.carbohidratosG,
      dia.grasasG,
      dia.fibraG,
      dia.entrenamientos,
      dia.series
    ].join(',')
  );
  return [CABECERA_CSV_HISTORIAL, ...filas].join('\n');
}
