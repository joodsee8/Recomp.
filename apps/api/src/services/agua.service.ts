/**
 * agua.service.ts
 * ---------------
 * Lógica pura del registro de agua: meta diaria según el peso corporal y
 * resumen de progreso. Sin acceso a Mongo: recibe los valores ya leídos
 * y devuelve el cálculo, para que sea testeable sin base de datos.
 */

export interface ResumenAgua {
  totalMl: number;
  metaMl: number;
  porcentaje: number;
}

/** 35 ml por kg de peso corporal; sin peso conocido, 2500 ml. */
export function metaAguaMl(pesoKg?: number): number {
  return pesoKg ? Math.round(pesoKg * 35) : 2500;
}

export function resumenAgua(totalMl: number, metaMl: number): ResumenAgua {
  return {
    totalMl,
    metaMl,
    porcentaje: metaMl > 0 ? Math.round((totalMl / metaMl) * 100) : 0
  };
}
