import { useState, type FormEvent } from 'react';
import type { AlimentoCatalogo } from '../../types/api';
import { buscarAlimentos } from '../../services/alimentos.service';
import './AgregarAlimentoForm.css';

interface Props {
  onAgregar: (alimentoId: string, cantidadG: number, alimento: AlimentoCatalogo) => Promise<void>;
}

export function AgregarAlimentoForm({ onAgregar }: Props) {
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState<AlimentoCatalogo[]>([]);
  const [seleccionado, setSeleccionado] = useState<AlimentoCatalogo | null>(null);
  const [cantidad, setCantidad] = useState('100');
  const [unidad, setUnidad] = useState<'gramos' | 'piezas'>('gramos');
  const [buscando, setBuscando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function manejarCambioBusqueda(valor: string) {
    setBusqueda(valor);
    setSeleccionado(null);

    if (valor.trim().length < 2) {
      setResultados([]);
      return;
    }

    setBuscando(true);
    try {
      const { alimentos } = await buscarAlimentos(valor.trim());
      setResultados(alimentos);
    } catch {
      setResultados([]);
    } finally {
      setBuscando(false);
    }
  }

  async function manejarSubmit(evento: FormEvent) {
    evento.preventDefault();
    if (!seleccionado) return;

    const valor = Number(cantidad);
    if (!valor || valor <= 0) {
      setError('La cantidad tiene que ser mayor a 0');
      return;
    }

    setEnviando(true);
    setError(null);
    try {
      const gramos =
        unidad === 'piezas' && seleccionado.porcionComunG
          ? Math.round(valor * seleccionado.porcionComunG)
          : valor;
      await onAgregar(seleccionado.alimentoId, gramos, seleccionado);
      setBusqueda('');
      setResultados([]);
      setSeleccionado(null);
      setCantidad('100');
      setUnidad('gramos');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo registrar el alimento');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="agregar-alimento" onSubmit={manejarSubmit}>
      <div className="campo">
        <label htmlFor="buscar-alimento">Agregar alimento</label>
        <input
          id="buscar-alimento"
          type="text"
          placeholder="Ej. pechuga de pollo…"
          value={busqueda}
          onChange={(e) => manejarCambioBusqueda(e.target.value)}
          autoComplete="off"
        />
      </div>

      {busqueda.trim().length >= 2 && !seleccionado && (
        <div className="agregar-alimento-resultados">
          {buscando && <div className="agregar-alimento-vacio">Buscando…</div>}
          {!buscando && resultados.length === 0 && (
            <div className="agregar-alimento-vacio">Sin resultados para "{busqueda}"</div>
          )}
          {resultados.map((alimento) => (
            <button
              type="button"
              key={alimento.alimentoId}
              className="agregar-alimento-resultado"
              onClick={() => {
                setSeleccionado(alimento);
                if (alimento.porcionComunG) {
                  setUnidad('piezas');
                  setCantidad('1');
                } else {
                  setUnidad('gramos');
                  setCantidad('100');
                }
                setBusqueda(alimento.nombre);
                setResultados([]);
              }}
            >
              <span>{alimento.nombre}</span>
              <span className="dato-numerico agregar-alimento-resultado-kcal">
                {alimento.macrosPor100g.calorias} kcal/100g
              </span>
            </button>
          ))}
        </div>
      )}

      {seleccionado && (
        <div className="agregar-alimento-cantidad">
          <div className="campo">
            <label htmlFor="cantidad-g">
              {unidad === 'piezas'
                ? `Cantidad (${seleccionado.porcionComunNombre ?? 'porción'})`
                : 'Cantidad (g)'}
            </label>
            <input
              id="cantidad-g"
              type="number"
              min={0}
              step={unidad === 'piezas' ? 0.5 : 1}
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
            />
            {seleccionado.porcionComunG && (
              <div className="agregar-alimento-unidad">
                <button
                  type="button"
                  className={unidad === 'piezas' ? 'activo' : ''}
                  onClick={() => {
                    setUnidad('piezas');
                    setCantidad('1');
                  }}
                >
                  Piezas
                </button>
                <button
                  type="button"
                  className={unidad === 'gramos' ? 'activo' : ''}
                  onClick={() => {
                    setUnidad('gramos');
                    setCantidad(String(seleccionado.porcionComunG));
                  }}
                >
                  Gramos
                </button>
                {unidad === 'piezas' && Number(cantidad) > 0 && (
                  <span className="dato-numerico">
                    = {Math.round(Number(cantidad) * seleccionado.porcionComunG)} g
                  </span>
                )}
              </div>
            )}
          </div>
          <button type="submit" className="boton boton-primario" disabled={enviando}>
            {enviando ? 'Agregando…' : 'Agregar'}
          </button>
        </div>
      )}

      {error && <p className="error-mensaje">{error}</p>}
    </form>
  );
}
