import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { ProgresoChart } from '../components/history/ProgresoChart';
import { HistorialList } from '../components/history/HistorialList';
import * as ejerciciosService from '../services/ejercicios.service';
import * as workoutLogsService from '../services/workoutLogs.service';
import * as pesoService from '../services/peso.service';
import * as historialService from '../services/historial.service';
import type { EjercicioCatalogo, PesoRegistro, TendenciaPeso, WorkoutLog, PuntoDeProgreso } from '../types/api';

function fechaISO(diasAtras: number): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - diasAtras);
  return fecha.toISOString().slice(0, 10);
}

function fechaHoyISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function HistorialPage() {
  const [ejercicios, setEjercicios] = useState<EjercicioCatalogo[]>([]);
  const [ejercicioId, setEjercicioId] = useState('');
  const [progreso, setProgreso] = useState<PuntoDeProgreso[]>([]);
  const [cargandoProgreso, setCargandoProgreso] = useState(false);

  const [sesiones, setSesiones] = useState<WorkoutLog[]>([]);
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [cargandoSesiones, setCargandoSesiones] = useState(true);

  const [pesos, setPesos] = useState<PesoRegistro[]>([]);
  const [tendencia, setTendencia] = useState<TendenciaPeso | null>(null);
  const [cargandoPesos, setCargandoPesos] = useState(true);

  const [desdeExportar, setDesdeExportar] = useState(fechaISO(30));
  const [hastaExportar, setHastaExportar] = useState(fechaHoyISO());
  const [exportando, setExportando] = useState(false);
  const [errorExportar, setErrorExportar] = useState<string | null>(null);

  useEffect(() => {
    ejerciciosService.listarEjercicios().then(({ ejercicios: lista }) => {
      setEjercicios(lista);
      if (lista.length > 0) setEjercicioId(lista[0].ejercicioId);
    });
  }, []);

  useEffect(() => {
    if (!ejercicioId) return;
    setCargandoProgreso(true);
    workoutLogsService
      .obtenerProgresoEjercicio(ejercicioId)
      .then(({ progreso: puntos }) => setProgreso(puntos))
      .finally(() => setCargandoProgreso(false));
  }, [ejercicioId]);

  useEffect(() => {
    setCargandoSesiones(true);
    workoutLogsService
      .listarHistorial({ page: pagina, limit: 10 })
      .then(({ sesiones: lista, paginacion }) => {
        setSesiones(lista);
        setTotalPaginas(paginacion.totalPaginas);
      })
      .finally(() => setCargandoSesiones(false));
  }, [pagina]);

  useEffect(() => {
    pesoService
      .obtenerPesos(fechaISO(30), fechaHoyISO())
      .then(({ registros, tendencia: tendenciaRecibida }) => {
        setPesos(registros);
        setTendencia(tendenciaRecibida);
      })
      .finally(() => setCargandoPesos(false));
  }, []);

  async function manejarExportar() {
    setExportando(true);
    setErrorExportar(null);
    try {
      await historialService.exportarCsv(desdeExportar, hastaExportar);
    } catch (e) {
      setErrorExportar(e instanceof Error ? e.message : 'No se pudo exportar el historial');
    } finally {
      setExportando(false);
    }
  }

  const datosPeso = pesos.map((r) => ({
    fecha: new Date(r.fecha).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }),
    pesoKg: r.pesoKg
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      <h1>Historial</h1>

      <section className="tarjeta">
        <div className="campo" style={{ marginBottom: 'var(--space-4)' }}>
          <label htmlFor="select-ejercicio">Sobrecarga progresiva</label>
          <select id="select-ejercicio" value={ejercicioId} onChange={(e) => setEjercicioId(e.target.value)}>
            {ejercicios.map((ej) => (
              <option key={ej.ejercicioId} value={ej.ejercicioId}>
                {ej.nombre}
              </option>
            ))}
          </select>
        </div>

        {cargandoProgreso ? <div className="estado-vacio">Cargando…</div> : <ProgresoChart puntos={progreso} />}
      </section>

      <section className="tarjeta">
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Peso</h3>
        {cargandoPesos ? (
          <div className="estado-vacio">Cargando…</div>
        ) : pesos.length === 0 ? (
          <div className="estado-vacio">Sin registros de peso en los últimos 30 días. Regístralo en tu perfil.</div>
        ) : (
          <>
            {tendencia && tendencia.registros > 1 && (
              <p style={{ marginBottom: 'var(--space-3)', color: 'var(--color-text-muted)' }}>
                {tendencia.inicioKg} kg → {tendencia.actualKg} kg ({tendencia.cambioKg > 0 ? '+' : ''}
                {tendencia.cambioKg} kg en {tendencia.dias} días · {tendencia.cambioPorSemanaKg} kg/semana)
              </p>
            )}
            <div className="progreso-chart">
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={datosPeso} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="#2b2476" vertical={false} />
                  <XAxis
                    dataKey="fecha"
                    tick={{ fill: '#b1abe6', fontSize: 13, fontFamily: 'var(--font-display)' }}
                    axisLine={{ stroke: '#4237b0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#b1abe6', fontSize: 13, fontFamily: 'var(--font-display)' }}
                    axisLine={false}
                    tickLine={false}
                    width={40}
                    domain={['dataMin - 1', 'dataMax + 1']}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#2b2476',
                      border: '3px solid #6a5cf0',
                      borderRadius: 10,
                      fontFamily: 'var(--font-display)',
                      fontSize: 14
                    }}
                    labelStyle={{ color: '#b1abe6' }}
                    formatter={(valor: number) => [`${valor} kg`, 'Peso']}
                  />
                  <Line type="monotone" dataKey="pesoKg" stroke="#ffd23f" strokeWidth={3} dot={{ r: 4, fill: '#b1abe6', stroke: 'none' }} activeDot={{ r: 8 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </section>

      <section className="tarjeta">
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Exportar historial</h3>
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <div className="campo" style={{ flex: 1, minWidth: '9rem' }}>
            <label htmlFor="exportar-desde">Desde</label>
            <input id="exportar-desde" type="date" value={desdeExportar} max={hastaExportar} onChange={(e) => setDesdeExportar(e.target.value)} />
          </div>
          <div className="campo" style={{ flex: 1, minWidth: '9rem' }}>
            <label htmlFor="exportar-hasta">Hasta</label>
            <input id="exportar-hasta" type="date" value={hastaExportar} min={desdeExportar} max={fechaHoyISO()} onChange={(e) => setHastaExportar(e.target.value)} />
          </div>
        </div>
        {errorExportar && <p className="error-mensaje">{errorExportar}</p>}
        <button className="boton boton-primario" onClick={manejarExportar} disabled={exportando} style={{ marginTop: 'var(--space-3)' }}>
          {exportando ? 'Exportando…' : 'Exportar CSV'}
        </button>
      </section>

      <section className="tarjeta">
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Sesiones pasadas</h3>
        {cargandoSesiones ? (
          <div className="estado-vacio">Cargando…</div>
        ) : (
          <>
            <HistorialList sesiones={sesiones} />
            {totalPaginas > 1 && (
              <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)', justifyContent: 'center' }}>
                <button className="boton" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>
                  Anterior
                </button>
                <span className="dato-numerico" style={{ alignSelf: 'center', color: 'var(--color-text-muted)' }}>
                  {pagina} / {totalPaginas}
                </span>
                <button className="boton" disabled={pagina >= totalPaginas} onClick={() => setPagina((p) => p + 1)}>
                  Siguiente
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
