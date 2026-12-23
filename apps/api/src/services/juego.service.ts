export interface MetricasDia {
  seriesCompletadas: number;
  recordsPersonales: number;
  entrenoHoy: boolean;
  alimentosRegistrados: number;
  proteinaG: number;
  metaProteinaG: number;
  aguaMl: number;
  metaAguaMl: number;
  pesoRegistrado: boolean;
}

export interface PremioXp {
  clave: string;
  xp: number;
  etiqueta: string;
}

export interface Mision {
  id: string;
  etiqueta: string;
  meta: number;
  progreso: number;
  xp: number;
  completada: boolean;
}

const TITULOS_NIVEL: [number, string][] = [
  [1, 'Novato'],
  [3, 'Constante'],
  [5, 'Guerrero'],
  [8, 'Bestia'],
  [12, 'Máquina'],
  [18, 'Leyenda'],
  [25, 'Titán']
];

export function xpParaNivel(nivel: number): number {
  return Math.round(100 * Math.pow(nivel - 1, 1.5));
}

export function nivelDesdeXp(xpTotal: number): {
  nivel: number;
  titulo: string;
  xpEnNivel: number;
  xpSiguienteNivel: number;
  porcentaje: number;
} {
  let nivel = 1;
  while (xpParaNivel(nivel + 1) <= xpTotal) nivel++;
  const base = xpParaNivel(nivel);
  const siguiente = xpParaNivel(nivel + 1);
  const titulo = [...TITULOS_NIVEL].reverse().find(([n]) => nivel >= n)?.[1] ?? 'Novato';
  return {
    nivel,
    titulo,
    xpEnNivel: xpTotal - base,
    xpSiguienteNivel: siguiente - base,
    porcentaje: Math.min(100, Math.round(((xpTotal - base) / (siguiente - base)) * 100))
  };
}

export function premiosDelDia(fecha: string, m: MetricasDia): PremioXp[] {
  const premios: PremioXp[] = [];
  if (m.entrenoHoy) premios.push({ clave: `entreno:${fecha}`, xp: 30, etiqueta: 'Entrenamiento' });
  for (let n = 1; n <= Math.min(m.seriesCompletadas, 20); n++) {
    premios.push({ clave: `serie:${fecha}:${n}`, xp: 2, etiqueta: 'Serie' });
  }
  for (let n = 1; n <= Math.min(m.recordsPersonales, 5); n++) {
    premios.push({ clave: `pr:${fecha}:${n}`, xp: 15, etiqueta: 'Récord personal' });
  }
  if (m.alimentosRegistrados > 0) {
    premios.push({ clave: `comida:${fecha}`, xp: 10, etiqueta: 'Comida registrada' });
  }
  if (m.metaProteinaG > 0 && m.proteinaG >= m.metaProteinaG * 0.5) {
    premios.push({ clave: `proteina50:${fecha}`, xp: 15, etiqueta: 'Proteína al 50%' });
  }
  if (m.metaProteinaG > 0 && m.proteinaG >= m.metaProteinaG) {
    premios.push({ clave: `proteina100:${fecha}`, xp: 25, etiqueta: 'Proteína completa' });
  }
  const bloquesAgua = Math.min(Math.floor(m.aguaMl / 500), Math.ceil(m.metaAguaMl / 500));
  for (let n = 1; n <= bloquesAgua; n++) {
    premios.push({ clave: `agua:${fecha}:${n}`, xp: 5, etiqueta: 'Agua' });
  }
  if (m.pesoRegistrado) premios.push({ clave: `peso:${fecha}`, xp: 10, etiqueta: 'Peso registrado' });
  return premios;
}

interface PlantillaMision {
  id: string;
  etiqueta: string;
  meta: (m: MetricasDia) => number;
  progreso: (m: MetricasDia) => number;
  xp: number;
}

const POOL_MISIONES: PlantillaMision[] = [
  { id: 'series12', etiqueta: 'Completa 12 series', meta: () => 12, progreso: (m) => m.seriesCompletadas, xp: 40 },
  { id: 'series6', etiqueta: 'Completa 6 series', meta: () => 6, progreso: (m) => m.seriesCompletadas, xp: 25 },
  { id: 'proteina', etiqueta: 'Llega a tu meta de proteína', meta: (m) => Math.round(m.metaProteinaG), progreso: (m) => Math.round(m.proteinaG), xp: 40 },
  { id: 'agua', etiqueta: 'Completa tu agua del día', meta: (m) => m.metaAguaMl, progreso: (m) => m.aguaMl, xp: 30 },
  { id: 'comidas3', etiqueta: 'Registra 3 alimentos', meta: () => 3, progreso: (m) => m.alimentosRegistrados, xp: 20 },
  { id: 'peso', etiqueta: 'Registra tu peso', meta: () => 1, progreso: (m) => (m.pesoRegistrado ? 1 : 0), xp: 15 },
  { id: 'entreno', etiqueta: 'Entrena hoy', meta: () => 1, progreso: (m) => (m.entrenoHoy ? 1 : 0), xp: 35 },
  { id: 'pr', etiqueta: 'Rompe un récord personal', meta: () => 1, progreso: (m) => m.recordsPersonales, xp: 50 }
];

function semillaDeFecha(fecha: string): number {
  let h = 0;
  for (const c of fecha) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function misionesDelDia(fecha: string, m: MetricasDia): Mision[] {
  const pool = [...POOL_MISIONES];
  let semilla = semillaDeFecha(fecha);
  const elegidas: PlantillaMision[] = [];
  while (elegidas.length < 3 && pool.length > 0) {
    semilla = (semilla * 1103515245 + 12345) >>> 0;
    const candidata = pool.splice(semilla % pool.length, 1)[0];
    const familia = candidata.id.replace(/\d+$/, '');
    if (elegidas.some((e) => e.id.replace(/\d+$/, '') === familia)) continue;
    elegidas.push(candidata);
  }
  return elegidas.map((p) => {
    const meta = Math.max(1, p.meta(m));
    const progreso = Math.min(p.progreso(m), meta);
    return { id: p.id, etiqueta: p.etiqueta, meta, progreso, xp: p.xp, completada: progreso >= meta };
  });
}

function sumarDias(fechaISO: string, dias: number): string {
  const f = new Date(`${fechaISO}T00:00:00.000Z`);
  f.setUTCDate(f.getUTCDate() + dias);
  return f.toISOString().slice(0, 10);
}

function claveSemana(fechaISO: string): string {
  const f = new Date(`${fechaISO}T00:00:00.000Z`);
  const dia = (f.getUTCDay() + 6) % 7;
  f.setUTCDate(f.getUTCDate() - dia);
  return f.toISOString().slice(0, 10);
}

export function inicioSemana(fechaISO: string): string {
  return claveSemana(fechaISO);
}

export function calcularRacha(
  diasActivos: Set<string>,
  hoyISO: string,
  escudosExtra: number
): { racha: number; escudoUsado: boolean; escudosDisponibles: number } {
  let cursor = diasActivos.has(hoyISO) ? hoyISO : sumarDias(hoyISO, -1);
  if (!diasActivos.has(cursor)) {
    return { racha: 0, escudoUsado: false, escudosDisponibles: 1 + escudosExtra };
  }
  let racha = 0;
  let escudoUsado = false;
  const semanasConEscudo = new Set<string>();
  let escudosExtraRestantes = escudosExtra;
  while (true) {
    if (diasActivos.has(cursor)) {
      racha++;
      cursor = sumarDias(cursor, -1);
      continue;
    }
    const semana = claveSemana(cursor);
    if (!semanasConEscudo.has(semana)) {
      semanasConEscudo.add(semana);
      escudoUsado = true;
      cursor = sumarDias(cursor, -1);
      continue;
    }
    if (escudosExtraRestantes > 0) {
      escudosExtraRestantes--;
      escudoUsado = true;
      cursor = sumarDias(cursor, -1);
      continue;
    }
    break;
  }
  const escudoSemanaActual = semanasConEscudo.has(claveSemana(hoyISO)) ? 0 : 1;
  return { racha, escudoUsado, escudosDisponibles: escudoSemanaActual + escudosExtraRestantes };
}

export interface JefeSemanal {
  nombre: string;
  vidaTotal: number;
  vidaRestante: number;
  porcentajeDanio: number;
  derrotado: boolean;
  xpRecompensa: number;
}

const JEFES = ['La Pereza', 'El Sofá', 'La Hueva', 'El Antojo', 'La Procrastinación', 'El Retail'];

export function jefeDeLaSemana(
  semanaISO: string,
  entrenamientos: number,
  series: number
): JefeSemanal {
  const nombre = JEFES[semillaDeFecha(semanaISO) % JEFES.length];
  const danio = Math.min(100, Math.round((entrenamientos / 4) * 60 + (series / 60) * 40));
  return {
    nombre,
    vidaTotal: 100,
    vidaRestante: 100 - danio,
    porcentajeDanio: danio,
    derrotado: danio >= 100,
    xpRecompensa: 150
  };
}

export interface PremioCaja {
  tipo: 'xp' | 'titulo' | 'escudo';
  xp: number;
  etiqueta: string;
  titulo?: string;
}

const TITULOS_CAJA = ['Cazador de PRs', 'Sin Excusas', 'Modo Bestia', 'Constancia Pura', 'El que Sí Fue'];

export function tirarCaja(azar: () => number = Math.random): PremioCaja {
  const tiro = azar();
  if (tiro < 0.05) {
    const titulo = TITULOS_CAJA[Math.floor(azar() * TITULOS_CAJA.length)];
    return { tipo: 'titulo', xp: 50, etiqueta: `Título raro: ${titulo}`, titulo };
  }
  if (tiro < 0.15) return { tipo: 'escudo', xp: 20, etiqueta: 'Escudo de racha extra' };
  if (tiro < 0.3) return { tipo: 'xp', xp: 100, etiqueta: '¡Premio mayor!' };
  if (tiro < 0.6) return { tipo: 'xp', xp: 40, etiqueta: 'Buen botín' };
  return { tipo: 'xp', xp: 15, etiqueta: 'Botín' };
}
