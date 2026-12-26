import { useMemo, useRef, useState } from 'react';
import { ETIQUETAS, RECETAS, type Etiqueta, type Momento, type Receta } from '../data/recetas';
import { buscarAlimentos, crearAlimento } from '../services/alimentos.service';
import { agregarAlimentoConsumido } from '../services/macroLogs.service';
import { useJuego } from '../context/JuegoContext';
import './RecetasPage.css';

const MOMENTOS: { valor: Momento | 'todas'; texto: string }[] = [
  { valor: 'todas', texto: 'Todas' },
  { valor: 'desayuno', texto: 'Desayuno' },
  { valor: 'comida', texto: 'Comida' },
  { valor: 'cena', texto: 'Cena' },
  { valor: 'snack', texto: 'Snack' }
];

function sinAcentos(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function RecetasPage() {
  const { sincronizar } = useJuego();
  const [momento, setMomento] = useState<Momento | 'todas'>('todas');
  const [etiqueta, setEtiqueta] = useState<Etiqueta | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [abierta, setAbierta] = useState<string | null>(null);
  const [elegida, setElegida] = useState<string | null>(null);
  const [registrando, setRegistrando] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const tarjetasRef = useRef(new Map<string, HTMLElement>());

  const visibles = useMemo(() => {
    const q = sinAcentos(busqueda.trim());
    return RECETAS.filter((receta) => {
      if (momento !== 'todas' && !receta.momentos.includes(momento)) return false;
      if (etiqueta && !receta.etiquetas.includes(etiqueta)) return false;
      if (q && !sinAcentos(`${receta.nombre} ${receta.ingredientes.join(' ')}`).includes(q)) return false;
      return true;
    });
  }, [momento, etiqueta, busqueda]);

  function queCocinoHoy() {
    if (visibles.length === 0) return;
    const receta = visibles[Math.floor(Math.random() * visibles.length)];
    setElegida(receta.id);
    setAbierta(receta.id);
    requestAnimationFrame(() => {
      tarjetasRef.current.get(receta.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  async function registrar(receta: Receta) {
    setRegistrando(receta.id);
    setMensaje(null);
    setError(null);
    try {
      const { alimentos } = await buscarAlimentos(receta.nombre);
      let alimento = alimentos.find(
        (a) => a.nombre === receta.nombre && a.categoria === 'receta'
      );
      if (!alimento) {
        const factor = 100 / receta.porcionG;
        const creado = await crearAlimento({
          nombre: receta.nombre,
          categoria: 'receta',
          macrosPor100g: {
            calorias: Math.round(receta.macros.calorias * factor),
            proteinaG: Math.round(receta.macros.proteinaG * factor * 10) / 10,
            carbohidratosG: Math.round(receta.macros.carbohidratosG * factor * 10) / 10,
            grasasG: Math.round(receta.macros.grasasG * factor * 10) / 10,
            fibraG: Math.round(receta.macros.fibraG * factor * 10) / 10
          },
          porcionComunG: receta.porcionG,
          porcionComunNombre: '1 porción'
        });
        alimento = creado.alimento;
      }
      const hoy = new Date().toISOString().slice(0, 10);
      await agregarAlimentoConsumido(hoy, alimento.alimentoId, receta.porcionG);
      void sincronizar();
      setMensaje(`${receta.nombre} registrada en tu día.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo registrar la receta');
    } finally {
      setRegistrando(null);
    }
  }

  return (
    <div className="recetas-pagina">
      <header>
        <h1>Recetas</h1>
        <h2>{visibles.length} de {RECETAS.length}</h2>
      </header>

      <button type="button" className="boton boton-primario recetas-azar" onClick={queCocinoHoy} disabled={visibles.length === 0}>
        ¿Qué cocino hoy?
      </button>

      <div className="campo">
        <label htmlFor="recetas-buscar">Buscar</label>
        <input
          id="recetas-buscar"
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Ej. pollo, avena, frijoles"
          autoComplete="off"
        />
      </div>

      <div className="recetas-filtros" role="group" aria-label="Momento">
        {MOMENTOS.map(({ valor, texto }) => (
          <button
            key={valor}
            type="button"
            className={`recetas-chip${momento === valor ? ' recetas-chip--activo' : ''}`}
            onClick={() => setMomento(valor)}
          >
            {texto}
          </button>
        ))}
      </div>

      <div className="recetas-filtros" role="group" aria-label="Etiquetas">
        {ETIQUETAS.map(({ valor, texto }) => (
          <button
            key={valor}
            type="button"
            className={`recetas-chip${etiqueta === valor ? ' recetas-chip--activo' : ''}`}
            onClick={() => setEtiqueta(etiqueta === valor ? null : valor)}
          >
            {texto}
          </button>
        ))}
      </div>

      {mensaje && <p className="recetas-mensaje">{mensaje}</p>}
      {error && <p className="error-mensaje">{error}</p>}
      {visibles.length === 0 && <div className="estado-vacio">Ninguna receta con ese filtro.</div>}

      <div className="recetas-lista">
        {visibles.map((receta) => {
          const estaAbierta = abierta === receta.id;
          return (
            <article
              key={receta.id}
              ref={(el) => {
                if (el) tarjetasRef.current.set(receta.id, el);
                else tarjetasRef.current.delete(receta.id);
              }}
              className={`tarjeta recetas-tarjeta${elegida === receta.id ? ' recetas-tarjeta--elegida' : ''}`}
            >
              <button
                type="button"
                className="recetas-encabezado"
                onClick={() => setAbierta(estaAbierta ? null : receta.id)}
                aria-expanded={estaAbierta}
              >
                <span className="recetas-nombre">{receta.nombre}</span>
                <span className="recetas-meta">
                  {receta.tiempoMin} min · {receta.porciones} {receta.porciones === 1 ? 'porción' : 'porciones'}
                </span>
              </button>

              <div className="recetas-macros">
                <span className="recetas-kcal dato-numerico">{receta.macros.calorias} kcal</span>
                <span className="recetas-macro recetas-macro--proteina">P {receta.macros.proteinaG} g</span>
                <span className="recetas-macro recetas-macro--carbos">C {receta.macros.carbohidratosG} g</span>
                <span className="recetas-macro recetas-macro--grasa">G {receta.macros.grasasG} g</span>
              </div>

              {receta.etiquetas.length > 0 && (
                <div className="recetas-etiquetas">
                  {receta.etiquetas.map((valor) => (
                    <span key={valor} className="recetas-etiqueta">
                      {ETIQUETAS.find((e) => e.valor === valor)?.texto}
                    </span>
                  ))}
                </div>
              )}

              {estaAbierta && (
                <div className="recetas-detalle">
                  <h3>Ingredientes</h3>
                  <ul className="recetas-ingredientes">
                    {receta.ingredientes.map((ingrediente) => (
                      <li key={ingrediente}>{ingrediente}</li>
                    ))}
                  </ul>
                  <h3>Pasos</h3>
                  <ol className="recetas-pasos">
                    {receta.pasos.map((paso) => (
                      <li key={paso}>{paso}</li>
                    ))}
                  </ol>
                  <button
                    type="button"
                    className="boton recetas-registrar"
                    onClick={() => registrar(receta)}
                    disabled={registrando === receta.id}
                  >
                    {registrando === receta.id ? 'Registrando…' : 'Registrar en mi día'}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
