/**
 * api.ts (types)
 * --------------
 * Espejo de las formas de respuesta reales de la API — mismos nombres de
 * campo que los controllers del backend (rutina.controller.ts,
 * macroLog.controller.ts, workoutLog.controller.ts, etc.), para que no haya
 * que traducir nada al consumir fetch().
 */

export interface Macros {
  calorias: number;
  proteinaG: number;
  carbohidratosG: number;
  grasasG: number;
  fibraG: number;
}

export interface PorcentajeCumplido {
  calorias: number;
  proteinaG: number;
  carbohidratosG: number;
  grasasG: number;
}

// ---------- Auth ----------

export interface Usuario {
  id: string;
  email: string;
  nombre: string;
  perfil?: Perfil | null;
}

export interface RespuestaAuth {
  token: string;
  usuario: Usuario;
}

// ---------- Perfil / meta personal ----------

export type Sexo = 'hombre' | 'mujer';
export type NivelActividad = 'sedentario' | 'ligero' | 'moderado' | 'activo' | 'muy_activo';
export type Objetivo = 'recomposicion' | 'bajar' | 'subir' | 'mantener';
export type MetaOrigen = 'personal' | 'general';

export interface Perfil {
  pesoKg?: number;
  alturaCm?: number;
  edad?: number;
  sexo?: Sexo;
  nivelActividad?: NivelActividad;
  objetivo?: Objetivo;
}

export interface RespuestaPerfil {
  usuario: Usuario;
  meta: Macros;
  metaOrigen: MetaOrigen;
}

// ---------- Rutina / Ejercicio ----------

export interface EjercicioCatalogo {
  ejercicioId: string;
  nombre: string;
  grupoMuscularPrincipal: string;
  equipo: string;
  videoUrl: string | null;
}

export interface RutinaResumen {
  rutinaId: string;
  nombre: string;
  objetivo: string;
  diasPorSemana: number;
  activa: boolean;
}

export interface DiaRutinaResumen {
  diaId: string;
  orden: number;
  nombreDia: string;
  enfoque?: string;
  gruposMusculares?: string[];
}

export interface RutinaCompleta extends RutinaResumen {
  version: string;
  notasGenerales?: string;
  dias: DiaRutinaResumen[];
}

export interface EjercicioDeDiaResuelto {
  ejercicioId: string;
  orden: number;
  series: number;
  repsMin: number;
  repsMax: number;
  descansoSegundos: number;
  notas?: string;
  nombre: string;
  grupoMuscularPrincipal: string | null;
  equipo: string | null;
  videoUrl: string | null;
}

export interface DiaDeRutinaResuelto {
  rutinaId: string;
  diaId: string;
  nombreDia: string;
  enfoque: string | null;
  gruposMusculares: string[];
  ejercicios: EjercicioDeDiaResuelto[];
  calentamiento: { duracionMinutos: string; descripcion: string } | null;
}

// ---------- WorkoutLog ----------

export interface SerieRegistrada {
  numeroSerie: number;
  pesoKg: number;
  repsLogradas: number;
  rirReportado?: number;
  completada: boolean;
  esRecordPersonal?: boolean;
}

export interface EjercicioRegistrado {
  ejercicioId: string;
  nombreEjercicio: string;
  series: SerieRegistrada[];
  notas?: string;
}

export interface WorkoutLog {
  _id: string;
  userId: string;
  fecha: string;
  diaRutinaId: string;
  nombreDia: string;
  ejerciciosRegistrados: EjercicioRegistrado[];
  duracionMinutos?: number;
  notasSesion?: string;
  completado: boolean;
  createdAt: string;
}

export interface Paginacion {
  total: number;
  pagina: number;
  limite: number;
  totalPaginas: number;
}

export interface RespuestaHistorial {
  sesiones: WorkoutLog[];
  paginacion: Paginacion;
}

export interface PuntoDeProgreso {
  fecha: string;
  pesoMaximoKg: number;
  repsEnPesoMaximo: number;
  volumenTotalKg: number;
  huboRecordPersonal: boolean;
}

export interface RespuestaProgreso {
  ejercicioId: string;
  progreso: PuntoDeProgreso[];
}

// ---------- Alimento / Comida ----------

export interface AlimentoCatalogo {
  alimentoId: string;
  nombre: string;
  categoria: string;
  marca?: string;
  macrosPor100g: Macros;
  porcionComunG?: number;
  porcionComunNombre?: string;
  /** true si el alimento lo creó el propio usuario (POST /alimentos). */
  esPersonalizado?: boolean;
}

export interface ComidaResumen {
  comidaId: string;
  nombre: string;
  tipo?: string;
}

// ---------- MacroLog / Dashboard ----------

export interface AlimentoConsumido {
  _id: string;
  alimentoId: string;
  nombreAlimento: string;
  cantidadG: number;
  comidaId?: string;
  horaRegistro: string;
  macros: Macros;
}

export interface ResumenDelDia {
  fecha: string;
  alimentosConsumidos: AlimentoConsumido[];
  totales: Macros;
  meta: Macros;
  restante: Macros;
  porcentajeCumplido: PorcentajeCumplido;
  /** 'personal' si el día se calculó con el perfil del usuario, 'general' si usó la meta de dieta.json. */
  metaOrigen?: MetaOrigen;
}

// ---------- Dieta (plan semanal) ----------

/** 0 = lunes … 6 = domingo. */
export type TipoComida = 'desayuno' | 'comida' | 'cena' | 'snack';

export interface ComidaPlan {
  tipo: TipoComida;
  alimentoId?: string;
  comidaId?: string;
  cantidadG?: number;
  porciones?: number;
  /** Nombre a mostrar (alimento o comida del catálogo) o texto libre. */
  nombreLibre?: string;
}

export interface DiaPlan {
  dia: number;
  comidas: ComidaPlan[];
}

export interface PlanDieta {
  dias: DiaPlan[];
}

export interface ItemCompra {
  alimentoId: string;
  nombre: string;
  categoria: string;
  totalG: number;
}

// ---------- Peso ----------

export interface PesoRegistro {
  fecha: string;
  pesoKg: number;
}

export interface TendenciaPeso {
  registros: number;
  inicioKg: number;
  actualKg: number;
  cambioKg: number;
  dias: number;
  cambioPorSemanaKg: number;
}

// ---------- Agua ----------

export interface AguaHoy {
  fecha: string;
  totalMl: number;
  metaMl: number;
  porcentaje: number;
}

// ---------- Logros ----------

export type PeriodoLogro = 'diario' | 'semanal' | 'mensual';
export type CategoriaLogro = 'dieta' | 'ejercicio' | 'mixto';

export interface CriterioLogro {
  metrica: string;
  comparador: '>=' | '=';
  objetivo: number;
}

export interface Logro {
  _id: string;
  titulo: string;
  descripcion: string;
  categoria: CategoriaLogro;
  periodo: PeriodoLogro;
  icono: string;
  criterio: CriterioLogro;
  progresoActual: number;
  metaObjetivo: number;
  desbloqueado: boolean;
  fechaDesbloqueo?: string;
  fechaInicioPeriodo: string;
  fechaFinPeriodo: string;
}

export interface RespuestaLogros {
  activos: Logro[];
  desbloqueados: Logro[];
}

// ---------- Chat ----------

export interface MensajeChatBody {
  autor: 'usuario' | 'ia';
  texto: string;
}

export type AccionOpcionChat =
  | { tipo: 'registrar_alimento'; alimentoId: string; cantidadG: number; etiquetaCantidad?: string }
  | { tipo: 'preguntar_cantidad'; alimentoId: string };

export interface OpcionChat {
  etiqueta: string;
  texto: string;
  accion?: AccionOpcionChat;
}

export interface RespuestaChat {
  mensaje: string;
  opciones?: OpcionChat[];
}


// ---------- Juego ----------

export interface MisionJuego {
  id: string;
  etiqueta: string;
  meta: number;
  progreso: number;
  xp: number;
  completada: boolean;
}

export interface EventoXp {
  clave: string;
  xp: number;
  etiqueta: string;
}

export interface JefeJuego {
  nombre: string;
  vidaTotal: number;
  vidaRestante: number;
  porcentajeDanio: number;
  derrotado: boolean;
  xpRecompensa: number;
  entrenamientos: number;
  seriesSemana: number;
}

export interface EstadoJuego {
  xpTotal: number;
  nivel: number;
  titulo: string;
  titulos: string[];
  xpEnNivel: number;
  xpSiguienteNivel: number;
  porcentajeNivel: number;
  racha: number;
  escudosDisponibles: number;
  misiones: MisionJuego[];
  jefe: JefeJuego;
  cajaDisponible: boolean;
  eventosNuevos: EventoXp[];
  subioDeNivel: boolean;
}

export interface PremioCaja {
  tipo: 'xp' | 'titulo' | 'escudo';
  xp: number;
  etiqueta: string;
  titulo?: string;
}

export interface RespuestaCaja extends EstadoJuego {
  premioCaja: PremioCaja;
}
