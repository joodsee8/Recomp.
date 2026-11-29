/**
 * peso.service.ts
 * ---------------
 * Lógica pura del registro de peso: resumen de tendencia a partir de los
 * registros de un usuario. Sin acceso a Mongo: recibe los registros ya
 * leídos y devuelve el resumen, para que sea testeable sin base de datos.
 */

export interface RegistroPeso {
  fecha: string | Date;
  pesoKg: number;
}

export interface TendenciaPeso {
  registros: number;
  inicioKg: number | null;
  actualKg: number | null;
  cambioKg: number;
  dias: number;
  cambioPorSemanaKg: number;
}

const MS_POR_DIA = 24 * 60 * 60 * 1000;

function redondear1Decimal(n: number): number {
  return Math.round(n * 10) / 10;
}

export function resumenTendencia(registros: RegistroPeso[]): TendenciaPeso {
  const ordenados = [...registros].sort(
    (a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime()
  );

  if (ordenados.length === 0) {
    return {
      registros: 0,
      inicioKg: null,
      actualKg: null,
      cambioKg: 0,
      dias: 0,
      cambioPorSemanaKg: 0
    };
  }

  const inicioKg = ordenados[0].pesoKg;
  const actualKg = ordenados[ordenados.length - 1].pesoKg;
  const cambioKg = redondear1Decimal(actualKg - inicioKg);
  const dias = Math.round(
    (new Date(ordenados[ordenados.length - 1].fecha).getTime() -
      new Date(ordenados[0].fecha).getTime()) /
      MS_POR_DIA
  );

  const cambioPorSemanaKg =
    ordenados.length < 2 || dias < 7 ? 0 : redondear1Decimal(cambioKg / (dias / 7));

  return {
    registros: ordenados.length,
    inicioKg,
    actualKg,
    cambioKg,
    dias,
    cambioPorSemanaKg
  };
}
