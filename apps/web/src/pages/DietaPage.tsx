import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { ComidaPlan, ComidaResumen, DiaPlan, ItemCompra, TipoComida } from '../types/api';
import * as dietaService from '../services/dieta.service';
import * as comidasService from '../services/comidas.service';
import { AgregarAlimentoForm } from '../components/dashboard/AgregarAlimentoForm';
import './DietaPage.css';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const TIPOS: { valor: TipoComida; etiqueta: string }[] = [
  { valor: 'desayuno', etiqueta: 'Desayuno' },
  { valor: 'comida', etiqueta: 'Comida' },
  { valor: 'cena', etiqueta: 'Cena' },
  { valor: 'snack', etiqueta: 'Snack' }
];

/** 0 = lunes … 6 = domingo. */
function diaDeHoy(): number {
  return (new Date().getDay() + 6) % 7;
}

/** Lunes de la semana actual, ISO (YYYY-MM-DD): clave de las compras marcadas. */
function lunesDeEstaSemana(): string {
  const hoy = new Date();
  const lunes = new Date(hoy);
  lunes.setDate(hoy.getDate() - diaDeHoy());
  return lunes.toISOString().slice(0, 10);
}

function planVacio(): DiaPlan[] {
  return Array.from({ length: 7 }, (_, dia) => ({ dia, comidas: [] }));
}

function normalizarPlan(dias?: DiaPlan[]): DiaPlan[] {
  const base = planVacio();
  for (const dia of dias ?? []) {
    if (dia.dia >= 0 && dia.dia < 7) base[dia.dia] = { dia: dia.dia, comidas: dia.comidas ?? [] };
  }
  return base;
}

const TIPOS_VALIDOS: TipoComida[] = ['desayuno', 'comida', 'cena', 'snack'];

/**
 * Valida un JSON con la forma de `plan-recomp.json`: `{ dias: DiaPlan[] }`.
 * Devuelve el plan normalizado o lanza un Error legible. No guarda nada:
 * el plan importado solo se muestra en pantalla hasta pulsar Guardar plan.
 */
function validarPlanImportado(datos: unknown): DiaPlan[] {
  if (typeof datos !== 'object' || datos === null || !Array.isArray((datos as { dias?: unknown }).dias)) {
    throw new Error('El archivo debe ser un JSON con un arreglo "dias" (como plan-recomp.json).');
  }
  const dias = (datos as { dias: unknown[] }).dias;
  if (dias.length !== 7) throw new Error(`El plan debe traer 7 días, trae ${dias.length}.`);
  const vistos = new Set<number>();
  const plan: DiaPlan[] = [];
  for (const entrada of dias) {
    if (typeof entrada !== 'object' || entrada === null) throw new Error('Cada día debe ser un objeto con "dia" y "comidas".');
    const { dia, comidas } = entrada as { dia?: unknown; comidas?: unknown };
    if (typeof dia !== 'number' || !Number.isInteger(dia) || dia < 0 || dia > 6) {
      throw new Error('Cada día debe tener "dia" entre 0 (lunes) y 6 (domingo).');
    }
    if (vistos.has(dia)) throw new Error(`El día ${dia} viene repetido.`);
    vistos.add(dia);
    if (!Array.isArray(comidas)) throw new Error(`El día ${dia} debe traer un arreglo "comidas".`);
    const comidasValidas: ComidaPlan[] = comidas.map((comida) => {
      if (typeof comida !== 'object' || comida === null) throw new Error(`Una comida del día ${dia} no es un objeto válido.`);
      const { tipo, nombreLibre, alimentoId, comidaId, cantidadG, porciones } = comida as {
        tipo?: unknown;
        nombreLibre?: unknown;
        alimentoId?: unknown;
        comidaId?: unknown;
        cantidadG?: unknown;
        porciones?: unknown;
      };
      if (typeof tipo !== 'string' || !TIPOS_VALIDOS.includes(tipo as TipoComida)) {
        throw new Error(`Una comida del día ${dia} tiene un "tipo" inválido (debe ser desayuno, comida, cena o snack).`);
      }
      const item: ComidaPlan = { tipo: tipo as TipoComida };
      if (typeof nombreLibre === 'string' && nombreLibre.trim()) item.nombreLibre = nombreLibre.trim();
      if (typeof alimentoId === 'string' && alimentoId.trim()) item.alimentoId = alimentoId;
      if (typeof comidaId === 'string' && comidaId.trim()) item.comidaId = comidaId;
      if (typeof cantidadG === 'number' && cantidadG > 0) item.cantidadG = cantidadG;
      if (typeof porciones === 'number' && porciones > 0) item.porciones = porciones;
      if (!item.nombreLibre && !item.alimentoId && !item.comidaId) {
        throw new Error(`Una comida del día ${dia} no trae nombreLibre ni alimentoId ni comidaId.`);
      }
      return item;
    });
    plan.push({ dia, comidas: comidasValidas });
  }
  return normalizarPlan(plan);
}

function etiquetaComida(item: ComidaPlan): string {
  return item.nombreLibre ?? item.alimentoId ?? item.comidaId ?? 'Comida';
}

function detalleComida(item: ComidaPlan): string {
  if (item.cantidadG) return `${item.cantidadG} g`;
  if (item.porciones) return `${item.porciones} ${item.porciones === 1 ? 'porción' : 'porciones'}`;
  return '';
}

export function DietaPage() {
  const [pestana, setPestana] = useState<'plan' | 'compras'>('plan');
  const [plan, setPlan] = useState<DiaPlan[]>(planVacio());
  const [diaSeleccionado, setDiaSeleccionado] = useState(diaDeHoy());
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [sugiriendo, setSugiriendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [importando, setImportando] = useState(false);
  const inputImportarRef = useRef<HTMLInputElement>(null);

  const [tipoNuevo, setTipoNuevo] = useState<TipoComida>('desayuno');
  const [fuenteNueva, setFuenteNueva] = useState<'alimento' | 'comida'>('alimento');
  const [comidasCatalogo, setComidasCatalogo] = useState<ComidaResumen[]>([]);
  const [comidaIdSeleccionada, setComidaIdSeleccionada] = useState('');
  const [porcionesNueva, setPorcionesNueva] = useState('1');

  const [compras, setCompras] = useState<ItemCompra[]>([]);
  const [cargandoCompras, setCargandoCompras] = useState(false);
  const [marcadas, setMarcadas] = useState<Set<string>>(() => {
    try {
      const guardadas = localStorage.getItem(`recomp:compras:${lunesDeEstaSemana()}`);
      return new Set(guardadas ? (JSON.parse(guardadas) as string[]) : []);
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    dietaService
      .obtenerPlan()
      .then(({ plan: planGuardado }) => {
        if (planGuardado) setPlan(normalizarPlan(planGuardado.dias));
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'No se pudo cargar tu plan'))
      .finally(() => setCargando(false));
    comidasService
      .listarComidas()
      .then(({ comidas }) => {
        setComidasCatalogo(comidas);
        if (comidas.length > 0) setComidaIdSeleccionada(comidas[0].comidaId);
      })
      .catch(() => {
        // El catálogo de comidas es opcional: el plan con alimentos sigue funcionando.
      });
  }, []);

  useEffect(() => {
    if (pestana !== 'compras') return;
    setCargandoCompras(true);
    dietaService
      .obtenerCompras()
      .then(({ compras: lista }) => setCompras(lista))
      .catch((e) => setError(e instanceof Error ? e.message : 'No se pudo cargar la lista de compras'))
      .finally(() => setCargandoCompras(false));
  }, [pestana]);

  function actualizarDia(dia: number, comidas: ComidaPlan[]) {
    setPlan((actual) => actual.map((d) => (d.dia === dia ? { dia, comidas } : d)));
    setMensaje(null);
  }

  function agregarComida(nueva: ComidaPlan) {
    const dia = plan[diaSeleccionado];
    actualizarDia(diaSeleccionado, [...dia.comidas, nueva]);
  }

  function quitarComida(indice: number) {
    const dia = plan[diaSeleccionado];
    actualizarDia(
      diaSeleccionado,
      dia.comidas.filter((_, i) => i !== indice)
    );
  }

  async function manejarGuardar() {
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      await dietaService.guardarPlan(plan);
      setMensaje('Plan guardado.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el plan');
    } finally {
      setGuardando(false);
    }
  }

  async function manejarSugerir() {
    setSugiriendo(true);
    setError(null);
    setMensaje(null);
    try {
      const { plan: planSugerido } = await dietaService.sugerirPlan();
      setPlan(normalizarPlan(planSugerido.dias));
      setMensaje('Plan sugerido con tu meta. Revísalo y guarda si te convence.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo sugerir un plan');
    } finally {
      setSugiriendo(false);
    }
  }

  async function manejarImportar(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    // Permite volver a elegir el mismo archivo después de un error.
    evento.target.value = '';
    if (!archivo) return;
    setImportando(true);
    setError(null);
    setMensaje(null);
    try {
      const texto = await archivo.text();
      const datos: unknown = JSON.parse(texto);
      const planImportado = validarPlanImportado(datos);
      setPlan(planImportado);
      setDiaSeleccionado(diaDeHoy());
      setMensaje(
        `Plan importado de ${archivo.name}. Revísalo y pulsa "Guardar plan" para que quede en tu cuenta.`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo importar el archivo');
    } finally {
      setImportando(false);
    }
  }

  function manejarAgregarComidaCatalogo(evento: FormEvent) {
    evento.preventDefault();
    const comida = comidasCatalogo.find((c) => c.comidaId === comidaIdSeleccionada);
    if (!comida) return;
    const porciones = Number(porcionesNueva);
    agregarComida({
      tipo: tipoNuevo,
      comidaId: comida.comidaId,
      porciones: porciones > 0 ? porciones : 1,
      nombreLibre: comida.nombre
    });
  }

  function alternarMarcada(alimentoId: string) {
    setMarcadas((actual) => {
      const siguiente = new Set(actual);
      if (siguiente.has(alimentoId)) siguiente.delete(alimentoId);
      else siguiente.add(alimentoId);
      try {
        localStorage.setItem(`recomp:compras:${lunesDeEstaSemana()}`, JSON.stringify([...siguiente]));
      } catch {
        // Sin almacenamiento, la marca solo vive en esta sesión.
      }
      return siguiente;
    });
  }

  if (cargando) {
    return (
      <div className="dieta-pagina">
        <h1>Dieta</h1>
        <div className="estado-vacio">Cargando…</div>
      </div>
    );
  }

  const dia = plan[diaSeleccionado];

  return (
    <div className="dieta-pagina">
      <h1>Dieta</h1>

      <div className="dieta-pestanas" role="tablist" aria-label="Dieta">
        <button
          type="button"
          role="tab"
          aria-selected={pestana === 'plan'}
          className={`dieta-pestana${pestana === 'plan' ? ' dieta-pestana--activa' : ''}`}
          onClick={() => setPestana('plan')}
        >
          Plan semanal
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={pestana === 'compras'}
          className={`dieta-pestana${pestana === 'compras' ? ' dieta-pestana--activa' : ''}`}
          onClick={() => setPestana('compras')}
        >
          Compras
        </button>
      </div>

      {pestana === 'plan' && (
        <>
          <div className="dieta-dias" role="group" aria-label="Día de la semana">
            {DIAS.map((nombre, i) => (
              <button
                key={nombre}
                type="button"
                className={`dieta-dia${i === diaSeleccionado ? ' dieta-dia--activo' : ''}`}
                onClick={() => setDiaSeleccionado(i)}
              >
                {DIAS_CORTOS[i]}
              </button>
            ))}
          </div>

          <h2 style={{ marginTop: 'var(--space-2)' }}>{DIAS[diaSeleccionado]}</h2>

          {TIPOS.map(({ valor: tipo, etiqueta }) => {
            const comidasDelTipo = dia.comidas
              .map((item, indice) => ({ item, indice }))
              .filter(({ item }) => item.tipo === tipo);
            if (comidasDelTipo.length === 0) return null;
            return (
              <section key={tipo} className="tarjeta dieta-grupo">
                <h3>{etiqueta}</h3>
                <ul className="dieta-lista">
                  {comidasDelTipo.map(({ item, indice }) => (
                    <li key={indice} className="dieta-item">
                      <span>
                        {etiquetaComida(item)}
                        {detalleComida(item) && (
                          <span className="dato-numerico dieta-item-detalle"> · {detalleComida(item)}</span>
                        )}
                      </span>
                      <button
                        type="button"
                        className="dieta-quitar"
                        aria-label={`Quitar ${etiquetaComida(item)}`}
                        onClick={() => quitarComida(indice)}
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          {dia.comidas.length === 0 && (
            <div className="estado-vacio">Sin comidas para el {DIAS[diaSeleccionado].toLowerCase()}. Agrega una abajo.</div>
          )}

          <section className="tarjeta dieta-agregar">
            <h3>Agregar comida</h3>
            <div className="campo">
              <label htmlFor="tipo-comida">Tipo</label>
              <select id="tipo-comida" value={tipoNuevo} onChange={(e) => setTipoNuevo(e.target.value as TipoComida)}>
                {TIPOS.map(({ valor, etiqueta }) => (
                  <option key={valor} value={valor}>
                    {etiqueta}
                  </option>
                ))}
              </select>
            </div>

            <div className="dieta-fuentes" role="group" aria-label="Qué agregar">
              <button
                type="button"
                className={`dieta-fuente${fuenteNueva === 'alimento' ? ' dieta-fuente--activa' : ''}`}
                onClick={() => setFuenteNueva('alimento')}
              >
                Alimento
              </button>
              <button
                type="button"
                className={`dieta-fuente${fuenteNueva === 'comida' ? ' dieta-fuente--activa' : ''}`}
                onClick={() => setFuenteNueva('comida')}
              >
                Comida del catálogo
              </button>
            </div>

            {fuenteNueva === 'alimento' ? (
              <AgregarAlimentoForm
                onAgregar={async (alimentoId, cantidadG, alimento) => {
                  agregarComida({ tipo: tipoNuevo, alimentoId, cantidadG, nombreLibre: alimento.nombre });
                }}
              />
            ) : (
              <form onSubmit={manejarAgregarComidaCatalogo} className="dieta-comida-catalogo">
                <div className="campo">
                  <label htmlFor="comida-catalogo">Comida</label>
                  <select
                    id="comida-catalogo"
                    value={comidaIdSeleccionada}
                    onChange={(e) => setComidaIdSeleccionada(e.target.value)}
                  >
                    {comidasCatalogo.map((comida) => (
                      <option key={comida.comidaId} value={comida.comidaId}>
                        {comida.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="campo">
                  <label htmlFor="porciones">Porciones</label>
                  <input
                    id="porciones"
                    type="number"
                    min={1}
                    step="0.5"
                    value={porcionesNueva}
                    onChange={(e) => setPorcionesNueva(e.target.value)}
                  />
                </div>
                <button type="submit" className="boton boton-primario" disabled={comidasCatalogo.length === 0}>
                  Agregar
                </button>
              </form>
            )}
          </section>

          {error && <p className="error-mensaje">{error}</p>}
          {mensaje && <p className="dieta-mensaje">{mensaje}</p>}

          <div className="dieta-acciones">
            <button className="boton boton-primario" onClick={manejarGuardar} disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar plan'}
            </button>
            <button className="boton" onClick={manejarSugerir} disabled={sugiriendo}>
              {sugiriendo ? 'Sugiriendo…' : 'Sugerir plan'}
            </button>
            <button
              className="boton"
              type="button"
              onClick={() => inputImportarRef.current?.click()}
              disabled={importando}
            >
              {importando ? 'Importando…' : 'Importar JSON'}
            </button>
            <input
              ref={inputImportarRef}
              type="file"
              accept=".json,application/json"
              hidden
              aria-label="Importar plan semanal desde un archivo JSON"
              onChange={manejarImportar}
            />
          </div>
        </>
      )}

      {pestana === 'compras' && (
        <section className="tarjeta dieta-compras">
          <h2>Lista de compras</h2>
          <p className="dieta-compras-nota">Lo que necesitas esta semana según tu plan. Toca para marcar lo que ya compraste.</p>
          {cargandoCompras ? (
            <div className="estado-vacio">Cargando…</div>
          ) : compras.length === 0 ? (
            <div className="estado-vacio">Sin compras pendientes. Guarda un plan para generar la lista.</div>
          ) : (
            <ul className="dieta-lista">
              {compras.map((item) => (
                <li key={item.alimentoId} className="dieta-item">
                  <label className="dieta-compra">
                    <input
                      type="checkbox"
                      checked={marcadas.has(item.alimentoId)}
                      onChange={() => alternarMarcada(item.alimentoId)}
                    />
                    <span className={marcadas.has(item.alimentoId) ? 'dieta-compra--marcada' : ''}>
                      {item.nombre}
                      <span className="dato-numerico dieta-item-detalle">
                        {' '}
                        · {item.totalG} g · {item.categoria}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {error && <p className="error-mensaje">{error}</p>}
        </section>
      )}
    </div>
  );
}
