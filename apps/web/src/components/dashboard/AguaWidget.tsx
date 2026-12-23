import { useEffect, useState } from 'react';
import type { AguaHoy } from '../../types/api';
import * as aguaService from '../../services/agua.service';
import { useJuego } from '../../context/JuegoContext';
import './AguaWidget.css';

export function AguaWidget() {
  const [agua, setAgua] = useState<AguaHoy | null>(null);
  const [cargando, setCargando] = useState(true);
  const [sumando, setSumando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { sincronizar } = useJuego();

  useEffect(() => {
    aguaService
      .obtenerHoy()
      .then(setAgua)
      .catch((e) => setError(e instanceof Error ? e.message : 'No se pudo cargar el agua de hoy'))
      .finally(() => setCargando(false));
  }, []);

  async function manejarSumar(ml: number) {
    setSumando(true);
    setError(null);
    try {
      setAgua(await aguaService.sumarAgua(ml));
      void sincronizar();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo registrar el agua');
    } finally {
      setSumando(false);
    }
  }

  if (cargando) {
    return (
      <section className="tarjeta agua-widget">
        <h3>Agua de hoy</h3>
        <div className="estado-vacio">Cargando…</div>
      </section>
    );
  }

  const porcentaje = Math.min(100, Math.round(agua?.porcentaje ?? 0));

  return (
    <section className="tarjeta agua-widget">
      <h3>Agua de hoy</h3>
      {error && <p className="error-mensaje">{error}</p>}
      {agua ? (
        <>
          <p className="agua-widget-total">
            <strong className="dato-numerico">{agua.totalMl} ml</strong>
            <span> de {agua.metaMl} ml · {porcentaje}%</span>
          </p>
          <div
            className="agua-widget-barra"
            role="progressbar"
            aria-valuenow={porcentaje}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Agua de hoy: ${porcentaje}% de la meta`}
          >
            <div className="agua-widget-barra-relleno" style={{ width: `${porcentaje}%` }} />
          </div>
          <div className="agua-widget-botones">
            <button className="boton" onClick={() => manejarSumar(250)} disabled={sumando}>
              +250 ml
            </button>
            <button className="boton" onClick={() => manejarSumar(500)} disabled={sumando}>
              +500 ml
            </button>
          </div>
        </>
      ) : (
        <div className="estado-vacio">Sin datos de agua hoy.</div>
      )}
    </section>
  );
}
