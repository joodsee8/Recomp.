/**
 * chatRespuestas.service.ts
 * --------------------------
 * Redacción final del chat con plantillas (sin segunda llamada a Gemini):
 * los datos vienen del resultado real de la acción, así que los números
 * nunca se inventan y el formato es el mismo siempre. Función pura, sin
 * acceso a Mongo ni a Gemini — por eso tiene pruebas unitarias propias.
 */

export type TipoResultadoAccion =
  | 'alimento_registrado'
  | 'alimento_no_encontrado'
  | 'alimento_eliminado'
  | 'sesion_eliminada'
  | 'nada_que_eliminar'
  | 'resumen_dia'
  | 'busqueda_alimento'
  | 'sin_accion';

export interface ResultadoAccionChat {
  tipo: TipoResultadoAccion;
  datos: Record<string, unknown>;
}

interface MacrosResumen {
  calorias: number;
  proteinaG: number;
  carbohidratosG: number;
  grasasG: number;
  fibraG: number;
}

interface DatosResumenDia {
  totales: MacrosResumen;
  meta: MacrosResumen;
  restante: MacrosResumen;
  porcentajeCumplido: { calorias: number; proteinaG: number };
}

interface DatosAlimentoRegistrado extends DatosResumenDia {
  alimentoRegistrado: { nombre: string; cantidadG: number; macros: MacrosResumen };
}

interface DatosAlimentoEliminado extends DatosResumenDia {
  alimentoEliminado: { nombre: string; cantidadG: number };
  huboVariasCoincidencias: boolean;
}

interface DatosBusqueda {
  busqueda: string;
  candidatos: { nombre: string; macrosPor100g: MacrosResumen }[];
}

export function redactarRespuestaLocal(resultado: ResultadoAccionChat): string {
  const datos = resultado.datos;

  switch (resultado.tipo) {
    case 'alimento_registrado': {
      const d = datos as unknown as DatosAlimentoRegistrado;
      return (
        `Listo, registré ${d.alimentoRegistrado.cantidadG} g de ${d.alimentoRegistrado.nombre} ` +
        `(${d.alimentoRegistrado.macros.calorias} kcal, ${d.alimentoRegistrado.macros.proteinaG} g de proteína). ` +
        `Te quedan ${d.restante.calorias} kcal y ${d.restante.proteinaG} g de proteína hoy.`
      );
    }
    case 'alimento_no_encontrado': {
      const busqueda = typeof datos.busqueda === 'string' ? datos.busqueda : '';
      return busqueda
        ? `No encontré "${busqueda}" en el catálogo. Descríbelo distinto o dime la marca y lo busco de nuevo.`
        : 'No entendí qué alimento quieres registrar. Dime el nombre y la cantidad en gramos.';
    }
    case 'alimento_eliminado': {
      const d = datos as unknown as DatosAlimentoEliminado;
      const aclaracion = d.huboVariasCoincidencias
        ? ' Borré el registro más reciente que coincidía; si no era ese, dime y lo corregimos.'
        : '';
      return (
        `Borré ${d.alimentoEliminado.nombre} (${d.alimentoEliminado.cantidadG} g). ` +
        `Ahora llevas ${d.totales.calorias} kcal y te quedan ${d.restante.calorias} kcal hoy.${aclaracion}`
      );
    }
    case 'sesion_eliminada': {
      const nombreDia = typeof datos.nombreDia === 'string' ? datos.nombreDia : 'tu entrenamiento';
      const fecha = typeof datos.fecha === 'string' ? datos.fecha : '';
      return `Borré tu sesión de ${nombreDia}${fecha ? ` del ${fecha}` : ''}.`;
    }
    case 'nada_que_eliminar': {
      const motivo = typeof datos.motivo === 'string' ? datos.motivo : 'no encontré nada que borrar';
      return `No pude borrarlo: ${motivo}.`;
    }
    case 'resumen_dia': {
      const d = datos as unknown as DatosResumenDia;
      return (
        `Hoy llevas ${d.totales.calorias} de ${d.meta.calorias} kcal (${d.porcentajeCumplido.calorias}%) ` +
        `y ${d.totales.proteinaG} de ${d.meta.proteinaG} g de proteína (${d.porcentajeCumplido.proteinaG}%). ` +
        `Te quedan ${d.restante.calorias} kcal.`
      );
    }
    case 'busqueda_alimento': {
      const d = datos as unknown as DatosBusqueda;
      if (d.candidatos.length === 0) {
        return `No encontré "${d.busqueda}" en el catálogo.`;
      }
      const lineas = d.candidatos.slice(0, 3).map(
        (c) =>
          `${c.nombre}: ${c.macrosPor100g.calorias} kcal, ${c.macrosPor100g.proteinaG} g proteína, ` +
          `${c.macrosPor100g.carbohidratosG} g carbos, ${c.macrosPor100g.grasasG} g grasa por 100 g`
      );
      return lineas.join('\n');
    }
    default:
      return 'Listo.';
  }
}
