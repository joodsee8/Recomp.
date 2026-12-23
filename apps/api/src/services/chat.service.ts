import { Alimento, IAlimento } from '../models/Alimento.model';
import { generarJSON } from './gemini.service';
import {
  redactarRespuestaLocal,
  construirOpcionesCantidad,
  type OpcionChat,
  type AccionOpcionChat
} from './chatRespuestas.service';
import {
  obtenerResumenParaFecha,
  registrarAlimentoConsumido,
  eliminarAlimentoPorDescripcion,
  parsearFecha,
  fechaDeHoyISO
} from './macroLog.service';
import { eliminarSesion, obtenerSesionMasReciente } from './workoutLog.service';
import { AppError } from '../utils/AppError';

/**
 * chat.service.ts
 * ----------------
 * UNA sola llamada a Gemini por mensaje, en vez de dos: Gemini solo
 * clasifica qué quiere el usuario en JSON estructurado; el backend ejecuta
 * la acción real contra Mongo (reutilizando macroLog.service.ts /
 * workoutLog.service.ts, el mismo código que usa el Dashboard y el
 * Tracker), y la respuesta final se redacta con plantillas en código a
 * partir de los datos REALES del resultado — nunca se inventan números.
 *
 * Antes había una segunda llamada a Gemini para redactar la respuesta: la
 * mitad del costo y la latencia por mensaje, a cambio de un tono un poco
 * más "conversacional" en las confirmaciones. Las confirmaciones son
 * mejores con plantilla (números exactos, mismo formato siempre); el tono
 * de coach sigue vivo en la clasificación, que redacta directo las
 * respuestas libres (saludos, preguntas generales).
 */

interface MensajeHistorial {
  autor: 'usuario' | 'ia';
  texto: string;
}

type AccionChat =
  | 'buscar_alimento'
  | 'registrar_alimento'
  | 'consultar_resumen_dia'
  | 'eliminar_alimento_consumido'
  | 'eliminar_sesion_entrenamiento'
  | 'ninguna';

interface IntencionClasificada {
  tipo: 'accion' | 'respuesta';
  accion: AccionChat;
  alimentoBuscado?: string;
  cantidadG?: number;
  cantidadPiezas?: number;
  opcionesRespuesta?: string[];
  descripcionAEliminar?: string;
  diasAtras?: number;
  diaEntrenamientoMencionado?: string;
  mensajeDirecto?: string;
}

function construirSchemaIntencion(): Record<string, unknown> {
  return {
    type: 'OBJECT',
    properties: {
      tipo: { type: 'STRING', enum: ['accion', 'respuesta'] },
      accion: {
        type: 'STRING',
        enum: [
          'buscar_alimento',
          'registrar_alimento',
          'consultar_resumen_dia',
          'eliminar_alimento_consumido',
          'eliminar_sesion_entrenamiento',
          'ninguna'
        ]
      },
      alimentoBuscado: { type: 'STRING' },
      cantidadG: { type: 'NUMBER' },
      cantidadPiezas: { type: 'NUMBER' },
      opcionesRespuesta: { type: 'ARRAY', items: { type: 'STRING' } },
      descripcionAEliminar: { type: 'STRING' },
      diasAtras: { type: 'NUMBER' },
      diaEntrenamientoMencionado: { type: 'STRING' },
      mensajeDirecto: { type: 'STRING' }
    },
    required: ['tipo', 'accion']
  };
}

function construirPromptIntencion(mensaje: string, historial: MensajeHistorial[]): string {
  const historialTexto = historial
    .slice(-6)
    .map((m) => `${m.autor === 'usuario' ? 'Usuario' : 'A.D.A.M.'}: ${m.texto}`)
    .join('\n');

  return `Eres el clasificador de intención del asistente conversacional de una app de fitness/nutrición. Tu trabajo AHORA es solo clasificar, NO responderle al usuario todavía.

Acciones disponibles:
- "registrar_alimento": el usuario dice que comió/tomó algo (extrae "alimentoBuscado" = qué comió en lenguaje natural tal cual lo dijo, sin la cantidad; "cantidadG" = gramos SOLO si mencionó gramos/kilos; "cantidadPiezas" = número de piezas/porciones SOLO si dijo cuántas, ej. "2 tacos", "una torta", "medio plato" = 0.5. Si no dio ninguna cantidad, deja ambos campos vacíos).
- "buscar_alimento": pregunta si algo existe en el catálogo o cuántas calorías/macros tiene, sin querer registrarlo todavía.
- "consultar_resumen_dia": pregunta cómo va de calorías/macros/proteína hoy.
- "eliminar_alimento_consumido": pide borrar/quitar/corregir una comida que ya registró por error (extrae "descripcionAEliminar" = qué comida, en sus palabras; "diasAtras" = 0 si dice "hoy"/no especifica, 1 si dice "ayer").
- "eliminar_sesion_entrenamiento": pide borrar/quitar/corregir un entrenamiento que ya registró por error (extrae "diaEntrenamientoMencionado" si menciona cuál día de rutina, ej. "pierna", "torso" — si no lo dice, deja el campo vacío y se borra el más reciente).
- "ninguna": no aplica ninguna acción (saludo, agradecimiento, pregunta general de fitness). En este caso escribe la respuesta directa en "mensajeDirecto" (tono coach motivador, breve, en español, sin inventar datos numéricos del usuario que no tengas; si te toca presentarte, te llamas A.D.A.M.). Si tu respuesta hace una pregunta con respuestas acotadas (sí/no, elegir entre 2-4 cosas), pon esas respuestas cortas en "opcionesRespuesta" para mostrarlas como botones; si no, déjalo vacío.

Conversación reciente:
${historialTexto || '(sin mensajes previos)'}

Último mensaje del usuario: "${mensaje}"

Responde solo con el JSON pedido.`;
}

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function buscarCandidatosAlimento(texto: string): Promise<IAlimento[]> {
  const porTexto = await Alimento.find({ $text: { $search: texto } }, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } })
    .limit(5);
  if (porTexto.length > 0) return porTexto;
  return Alimento.find({ nombre: { $regex: escaparRegex(texto), $options: 'i' } }).limit(5);
}

function fechaHaceNDias(n: number): Date {
  const fecha = parsearFecha(fechaDeHoyISO());
  fecha.setUTCDate(fecha.getUTCDate() - n);
  return fecha;
}

export interface RespuestaChat {
  mensaje: string;
  opciones?: OpcionChat[];
}

function preguntarCantidad(alimento: IAlimento): RespuestaChat {
  return {
    mensaje: `¿Cuánto fue de ${alimento.nombre}? Toca una opción o dime los gramos.`,
    opciones: construirOpcionesCantidad(alimento)
  };
}

async function registrarYResponder(
  userId: string,
  alimentoId: string,
  cantidadG: number,
  etiquetaCantidad?: string
): Promise<RespuestaChat> {
  const fecha = parsearFecha(fechaDeHoyISO());
  const resultado = await registrarAlimentoConsumido(userId, fecha, alimentoId, cantidadG);
  const datos = {
    ...resultado,
    alimentoRegistrado: { ...resultado.alimentoRegistrado, etiquetaCantidad }
  };
  return {
    mensaje: redactarRespuestaLocal({ tipo: 'alimento_registrado', datos }),
    opciones: [{ etiqueta: '¿Cómo voy hoy?', texto: '¿Cómo voy hoy?' }]
  };
}

async function ejecutarAccionOpcion(userId: string, accion: AccionOpcionChat): Promise<RespuestaChat> {
  const alimento = await Alimento.findOne({
    alimentoId: accion.alimentoId,
    $or: [{ userId: null }, { userId }]
  });
  if (!alimento) {
    return { mensaje: redactarRespuestaLocal({ tipo: 'alimento_no_encontrado', datos: { busqueda: accion.alimentoId } }) };
  }
  if (accion.tipo === 'preguntar_cantidad') return preguntarCantidad(alimento);
  const cantidadG = Math.min(Math.max(Math.round(accion.cantidadG), 1), 5000);
  return registrarYResponder(userId, alimento.alimentoId, cantidadG, accion.etiquetaCantidad);
}

async function ejecutarAccion(userId: string, intencion: IntencionClasificada): Promise<RespuestaChat> {
  if (intencion.accion === 'consultar_resumen_dia') {
    const fecha = parsearFecha(fechaDeHoyISO());
    const resumen = await obtenerResumenParaFecha(userId, fecha);
    return { mensaje: redactarRespuestaLocal({ tipo: 'resumen_dia', datos: resumen }) };
  }

  if (intencion.accion === 'buscar_alimento' || intencion.accion === 'registrar_alimento') {
    if (!intencion.alimentoBuscado) {
      return { mensaje: redactarRespuestaLocal({ tipo: 'alimento_no_encontrado', datos: { busqueda: '' } }) };
    }

    const candidatos = await buscarCandidatosAlimento(intencion.alimentoBuscado);

    if (intencion.accion === 'buscar_alimento') {
      return {
        mensaje: redactarRespuestaLocal({
          tipo: 'busqueda_alimento',
          datos: {
            busqueda: intencion.alimentoBuscado,
            candidatos: candidatos.map((a) => ({ nombre: a.nombre, macrosPor100g: a.macrosPor100g }))
          }
        }),
        opciones: candidatos.slice(0, 3).map((a) => ({
          etiqueta: `Registrar ${a.nombre}`,
          texto: `Registrar ${a.nombre}`,
          accion: { tipo: 'preguntar_cantidad' as const, alimentoId: a.alimentoId }
        }))
      };
    }

    if (candidatos.length === 0) {
      return {
        mensaje: redactarRespuestaLocal({
          tipo: 'alimento_no_encontrado',
          datos: { busqueda: intencion.alimentoBuscado }
        })
      };
    }

    const mejorCandidato = candidatos[0];

    if (intencion.cantidadG && intencion.cantidadG > 0) {
      return registrarYResponder(userId, mejorCandidato.alimentoId, Math.round(intencion.cantidadG));
    }
    if (intencion.cantidadPiezas && intencion.cantidadPiezas > 0 && mejorCandidato.porcionComunG) {
      const gramos = Math.round(mejorCandidato.porcionComunG * intencion.cantidadPiezas);
      const nombrePorcion = mejorCandidato.porcionComunNombre?.trim() || '1 porción';
      const etiqueta =
        intencion.cantidadPiezas === 1 ? nombrePorcion : `${intencion.cantidadPiezas} × ${nombrePorcion}`;
      return registrarYResponder(userId, mejorCandidato.alimentoId, gramos, etiqueta);
    }
    return preguntarCantidad(mejorCandidato);
  }

  if (intencion.accion === 'eliminar_alimento_consumido') {
    if (!intencion.descripcionAEliminar) {
      return {
        mensaje: redactarRespuestaLocal({
          tipo: 'nada_que_eliminar',
          datos: { motivo: 'no especificó qué comida borrar' }
        })
      };
    }
    const fecha = fechaHaceNDias(intencion.diasAtras && intencion.diasAtras > 0 ? intencion.diasAtras : 0);
    try {
      const resultado = await eliminarAlimentoPorDescripcion(userId, fecha, intencion.descripcionAEliminar);
      return { mensaje: redactarRespuestaLocal({ tipo: 'alimento_eliminado', datos: resultado }) };
    } catch (error) {
      const mensaje = error instanceof AppError ? error.message : 'No se pudo eliminar';
      return { mensaje: redactarRespuestaLocal({ tipo: 'nada_que_eliminar', datos: { motivo: mensaje } }) };
    }
  }

  if (intencion.accion === 'eliminar_sesion_entrenamiento') {
    const sesion = await obtenerSesionMasReciente(userId);
    if (!sesion) {
      return {
        mensaje: redactarRespuestaLocal({
          tipo: 'nada_que_eliminar',
          datos: { motivo: 'no tienes sesiones de entrenamiento registradas' }
        })
      };
    }

    if (
      intencion.diaEntrenamientoMencionado &&
      !sesion.nombreDia.toLowerCase().includes(intencion.diaEntrenamientoMencionado.toLowerCase())
    ) {
      return {
        mensaje: redactarRespuestaLocal({
          tipo: 'nada_que_eliminar',
          datos: {
            motivo: `tu sesión más reciente es "${sesion.nombreDia}" (${sesion.fecha.toISOString().slice(0, 10)}), no "${intencion.diaEntrenamientoMencionado}" — confírmame si quieres borrar esa de todos modos`
          }
        }),
        opciones: [
          { etiqueta: 'Sí, bórrala', texto: 'Sí, borra mi sesión de entrenamiento más reciente' },
          { etiqueta: 'No, déjala', texto: 'No, déjala así' }
        ]
      };
    }

    const eliminada = await eliminarSesion(userId, String(sesion._id));
    return {
      mensaje: redactarRespuestaLocal({
        tipo: 'sesion_eliminada',
        datos: { nombreDia: eliminada.nombreDia, fecha: eliminada.fecha.toISOString().slice(0, 10) }
      })
    };
  }

  return { mensaje: redactarRespuestaLocal({ tipo: 'sin_accion', datos: {} }) };
}

export async function responderMensaje(
  userId: string,
  mensaje: string,
  historial: MensajeHistorial[] = [],
  accion?: AccionOpcionChat
): Promise<RespuestaChat> {
  if (accion) return ejecutarAccionOpcion(userId, accion);

  const intencion = await generarJSON<IntencionClasificada>({
    prompt: construirPromptIntencion(mensaje, historial),
    schema: construirSchemaIntencion()
  });

  if (intencion.tipo === 'respuesta' || intencion.accion === 'ninguna') {
    const opciones = (intencion.opcionesRespuesta ?? [])
      .map((o) => o.trim())
      .filter(Boolean)
      .slice(0, 4)
      .map((texto) => ({ etiqueta: texto, texto }));
    return {
      mensaje: intencion.mensajeDirecto?.trim() || 'Cuéntame qué comiste o cómo te fue en el entrenamiento de hoy.',
      opciones: opciones.length >= 2 ? opciones : undefined
    };
  }

  return ejecutarAccion(userId, intencion);
}
