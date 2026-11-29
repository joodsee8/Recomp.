import { useEffect, useState, type FormEvent } from 'react';
import type { Macros, NivelActividad, Objetivo, Perfil, Sexo } from '../types/api';
import * as perfilService from '../services/perfil.service';
import './PerfilPage.css';

const NIVELES_ACTIVIDAD: { valor: NivelActividad; etiqueta: string }[] = [
  { valor: 'sedentario', etiqueta: 'Sedentario (poco o nada de ejercicio)' },
  { valor: 'ligero', etiqueta: 'Ligero (1–3 días/semana)' },
  { valor: 'moderado', etiqueta: 'Moderado (3–5 días/semana)' },
  { valor: 'activo', etiqueta: 'Activo (6–7 días/semana)' },
  { valor: 'muy_activo', etiqueta: 'Muy activo (2 veces al día o trabajo físico)' }
];

const OBJETIVOS: { valor: Objetivo; etiqueta: string }[] = [
  { valor: 'recomposicion', etiqueta: 'Recomposición (bajar grasa y ganar músculo)' },
  { valor: 'bajar', etiqueta: 'Bajar de peso' },
  { valor: 'subir', etiqueta: 'Subir de peso (volumen)' },
  { valor: 'mantener', etiqueta: 'Mantener' }
];

function numeroOUndefined(valor: string): number | undefined {
  if (valor.trim() === '') return undefined;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : undefined;
}

/**
 * PerfilPage
 * ----------
 * Los 6 datos con los que la API calcula TU meta (Mifflin-St Jeor ×
 * actividad, proteína 2.2 g/kg, grasa 25% de kcal). Sin perfil completo,
 * el Dashboard usa la meta general de dieta.json — esta pantalla te dice
 * cuál estás usando y te deja completarlo.
 */
export function PerfilPage() {
  const [perfil, setPerfil] = useState<Perfil>({});
  const [meta, setMeta] = useState<Macros | null>(null);
  const [metaOrigen, setMetaOrigen] = useState<'personal' | 'general'>('general');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    perfilService
      .obtenerPerfil()
      .then(({ usuario, meta: metaVigente, metaOrigen: origen }) => {
        setPerfil(usuario.perfil ?? {});
        setMeta(metaVigente);
        setMetaOrigen(origen);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'No se pudo cargar tu perfil'))
      .finally(() => setCargando(false));
  }, []);

  async function manejarSubmit(evento: FormEvent) {
    evento.preventDefault();
    setError(null);
    setGuardado(false);
    setGuardando(true);
    try {
      const { meta: metaVigente, metaOrigen: origen } = await perfilService.actualizarPerfil(perfil);
      setMeta(metaVigente);
      setMetaOrigen(origen);
      setGuardado(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar tu perfil');
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) {
    return (
      <div className="perfil-pagina">
        <h1>Perfil</h1>
        <div className="estado-vacio">Cargando…</div>
      </div>
    );
  }

  return (
    <div className="perfil-pagina">
      <h1>Perfil</h1>
      <h2 style={{ marginTop: 'var(--space-2)', marginBottom: 'var(--space-5)' }}>
        Tu meta, calculada para ti
      </h2>

      {meta && (
        <div className="tarjeta perfil-meta">
          <p className="perfil-meta-titulo">
            {metaOrigen === 'personal' ? 'Meta personal activa' : 'Meta general (sin perfil completo)'}
          </p>
          <p className="perfil-meta-valores">
            <strong>{meta.calorias} kcal</strong>
            {' · '}
            {meta.proteinaG} g proteína · {meta.carbohidratosG} g carbos · {meta.grasasG} g grasa ·{' '}
            {meta.fibraG} g fibra
          </p>
          {metaOrigen === 'general' && (
            <p className="perfil-meta-nota">
              Esta es la meta general de la app. Completa los 6 datos y tu meta se calcula para ti.
            </p>
          )}
        </div>
      )}

      <form className="tarjeta perfil-form" onSubmit={manejarSubmit}>
        <div className="perfil-grid">
          <div className="campo">
            <label htmlFor="pesoKg">Peso (kg)</label>
            <input
              id="pesoKg"
              type="number"
              inputMode="decimal"
              min={30}
              max={300}
              step="0.1"
              value={perfil.pesoKg ?? ''}
              onChange={(e) => setPerfil({ ...perfil, pesoKg: numeroOUndefined(e.target.value) })}
              placeholder="88"
            />
          </div>

          <div className="campo">
            <label htmlFor="alturaCm">Altura (cm)</label>
            <input
              id="alturaCm"
              type="number"
              inputMode="numeric"
              min={120}
              max={230}
              value={perfil.alturaCm ?? ''}
              onChange={(e) => setPerfil({ ...perfil, alturaCm: numeroOUndefined(e.target.value) })}
              placeholder="175"
            />
          </div>

          <div className="campo">
            <label htmlFor="edad">Edad (años)</label>
            <input
              id="edad"
              type="number"
              inputMode="numeric"
              min={14}
              max={90}
              value={perfil.edad ?? ''}
              onChange={(e) => setPerfil({ ...perfil, edad: numeroOUndefined(e.target.value) })}
              placeholder="20"
            />
          </div>

          <div className="campo">
            <label htmlFor="sexo">Sexo</label>
            <select
              id="sexo"
              value={perfil.sexo ?? ''}
              onChange={(e) => setPerfil({ ...perfil, sexo: (e.target.value || undefined) as Sexo | undefined })}
            >
              <option value="">Elige…</option>
              <option value="hombre">Hombre</option>
              <option value="mujer">Mujer</option>
            </select>
          </div>

          <div className="campo perfil-campo-ancho">
            <label htmlFor="nivelActividad">Nivel de actividad</label>
            <select
              id="nivelActividad"
              value={perfil.nivelActividad ?? ''}
              onChange={(e) =>
                setPerfil({ ...perfil, nivelActividad: (e.target.value || undefined) as NivelActividad | undefined })
              }
            >
              <option value="">Elige…</option>
              {NIVELES_ACTIVIDAD.map(({ valor, etiqueta }) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </select>
          </div>

          <div className="campo perfil-campo-ancho">
            <label htmlFor="objetivo">Objetivo</label>
            <select
              id="objetivo"
              value={perfil.objetivo ?? ''}
              onChange={(e) =>
                setPerfil({ ...perfil, objetivo: (e.target.value || undefined) as Objetivo | undefined })
              }
            >
              <option value="">Elige…</option>
              {OBJETIVOS.map(({ valor, etiqueta }) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <p className="error-mensaje">{error}</p>}
        {guardado && (
          <p className="perfil-guardado">
            Guardado. {metaOrigen === 'personal' ? 'Tu meta ya es personal.' : 'Completa los 6 datos para activar tu meta personal.'}
          </p>
        )}

        <button className="boton boton-primario" type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar perfil'}
        </button>
      </form>
    </div>
  );
}
