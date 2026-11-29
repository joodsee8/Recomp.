import { useState, type FormEvent } from 'react';
import type { Macros } from '../../types/api';
import { crearAlimento } from '../../services/alimentos.service';
import './AgregarAlimentoPropioForm.css';

function numeroOUndefined(valor: string): number | undefined {
  if (valor.trim() === '') return undefined;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : undefined;
}

interface Props {
  /** Se llama con el alimento creado (ya aparece en el buscador: GET /alimentos devuelve globales + propios). */
  onCreado?: () => void;
}

/** Formulario compacto para dar de alta un alimento propio (macros por 100 g). */
export function AgregarAlimentoPropioForm({ onCreado }: Props) {
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('');
  const [marca, setMarca] = useState('');
  const [calorias, setCalorias] = useState('');
  const [proteinaG, setProteinaG] = useState('');
  const [carbohidratosG, setCarbohidratosG] = useState('');
  const [grasasG, setGrasasG] = useState('');
  const [fibraG, setFibraG] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creado, setCreado] = useState<string | null>(null);

  async function manejarSubmit(evento: FormEvent) {
    evento.preventDefault();
    if (!nombre.trim() || !categoria.trim()) {
      setError('Nombre y categoría son obligatorios');
      return;
    }
    const macros: Macros = {
      calorias: numeroOUndefined(calorias) ?? 0,
      proteinaG: numeroOUndefined(proteinaG) ?? 0,
      carbohidratosG: numeroOUndefined(carbohidratosG) ?? 0,
      grasasG: numeroOUndefined(grasasG) ?? 0,
      fibraG: numeroOUndefined(fibraG) ?? 0
    };
    setEnviando(true);
    setError(null);
    setCreado(null);
    try {
      const { alimento } = await crearAlimento({
        nombre: nombre.trim(),
        categoria: categoria.trim(),
        marca: marca.trim() || undefined,
        macrosPor100g: macros
      });
      setCreado(alimento.nombre);
      setNombre('');
      setCategoria('');
      setMarca('');
      setCalorias('');
      setProteinaG('');
      setCarbohidratosG('');
      setGrasasG('');
      setFibraG('');
      onCreado?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo crear el alimento');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="tarjeta agregar-propio">
      <h3>Agregar alimento propio</h3>
      <p className="agregar-propio-nota">Para alimentos que no están en el catálogo. Aparecerá en el buscador de alimentos.</p>
      <form onSubmit={manejarSubmit} className="agregar-propio-form">
        <div className="campo">
          <label htmlFor="propio-nombre">Nombre</label>
          <input id="propio-nombre" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Avena de mi marca" />
        </div>
        <div className="campo">
          <label htmlFor="propio-categoria">Categoría</label>
          <input id="propio-categoria" type="text" value={categoria} onChange={(e) => setCategoria(e.target.value)} placeholder="Ej. Cereales" autoComplete="off" />
        </div>
        <div className="campo">
          <label htmlFor="propio-marca">Marca (opcional)</label>
          <input id="propio-marca" type="text" value={marca} onChange={(e) => setMarca(e.target.value)} placeholder="Ej. Quaker" />
        </div>
        <div className="agregar-propio-macros">
          <div className="campo">
            <label htmlFor="propio-calorias">Kcal /100 g</label>
            <input id="propio-calorias" type="number" inputMode="decimal" min={0} step="0.1" value={calorias} onChange={(e) => setCalorias(e.target.value)} placeholder="389" />
          </div>
          <div className="campo">
            <label htmlFor="propio-proteina">Proteína /100 g</label>
            <input id="propio-proteina" type="number" inputMode="decimal" min={0} step="0.1" value={proteinaG} onChange={(e) => setProteinaG(e.target.value)} placeholder="16.9" />
          </div>
          <div className="campo">
            <label htmlFor="propio-carbos">Carbos /100 g</label>
            <input id="propio-carbos" type="number" inputMode="decimal" min={0} step="0.1" value={carbohidratosG} onChange={(e) => setCarbohidratosG(e.target.value)} placeholder="66.3" />
          </div>
          <div className="campo">
            <label htmlFor="propio-grasas">Grasa /100 g</label>
            <input id="propio-grasas" type="number" inputMode="decimal" min={0} step="0.1" value={grasasG} onChange={(e) => setGrasasG(e.target.value)} placeholder="6.9" />
          </div>
          <div className="campo">
            <label htmlFor="propio-fibra">Fibra /100 g</label>
            <input id="propio-fibra" type="number" inputMode="decimal" min={0} step="0.1" value={fibraG} onChange={(e) => setFibraG(e.target.value)} placeholder="10.6" />
          </div>
        </div>
        {error && <p className="error-mensaje">{error}</p>}
        {creado && <p className="agregar-propio-creado">"{creado}" ya está en tu catálogo.</p>}
        <button className="boton boton-primario" type="submit" disabled={enviando}>
          {enviando ? 'Creando…' : 'Crear alimento'}
        </button>
      </form>
    </section>
  );
}
