import { useState } from 'react';
import { useJuego } from '../../context/JuegoContext';
import './JuegoPanel.css';

export function JuegoPanel() {
  const { estado, abrirCaja } = useJuego();
  const [abriendo, setAbriendo] = useState(false);

  if (!estado) return null;

  async function manejarCaja() {
    setAbriendo(true);
    await abrirCaja();
    setAbriendo(false);
  }

  return (
    <section className="tarjeta juego-panel">
      <div className="juego-encabezado">
        <div className="juego-nivel">
          <span className="juego-nivel-numero">Nv {estado.nivel}</span>
          <span className="juego-titulo">{estado.titulo}</span>
        </div>
        <div className="juego-racha" title="Racha diaria">
          🔥 {estado.racha}
          <span className="juego-escudos">🛡️ {estado.escudosDisponibles}</span>
        </div>
      </div>

      <div className="juego-barra" role="progressbar" aria-valuenow={estado.porcentajeNivel} aria-valuemin={0} aria-valuemax={100} aria-label={`Nivel ${estado.nivel}: ${estado.porcentajeNivel}%`}>
        <div className="juego-barra-relleno" style={{ width: `${estado.porcentajeNivel}%` }} />
      </div>
      <p className="juego-xp-texto">
        {estado.xpEnNivel} / {estado.xpSiguienteNivel} XP · {estado.xpTotal} total
      </p>

      <h3 className="juego-subtitulo">Misiones de hoy</h3>
      <ul className="juego-misiones">
        {estado.misiones.map((m) => (
          <li key={m.id} className={m.completada ? 'juego-mision juego-mision--lista' : 'juego-mision'}>
            <span className="juego-mision-check">{m.completada ? '✓' : '○'}</span>
            <span className="juego-mision-etiqueta">{m.etiqueta}</span>
            <span className="juego-mision-progreso">
              {m.progreso}/{m.meta} · +{m.xp} XP
            </span>
          </li>
        ))}
      </ul>

      <h3 className="juego-subtitulo">Jefe de la semana: {estado.jefe.nombre}</h3>
      <div className="juego-barra juego-barra--jefe" role="progressbar" aria-valuenow={estado.jefe.vidaRestante} aria-valuemin={0} aria-valuemax={100} aria-label={`Vida del jefe: ${estado.jefe.vidaRestante}%`}>
        <div className="juego-barra-relleno juego-barra-relleno--jefe" style={{ width: `${estado.jefe.vidaRestante}%` }} />
      </div>
      <p className="juego-xp-texto">
        {estado.jefe.derrotado
          ? `Derrotado. +${estado.jefe.xpRecompensa} XP cobrados.`
          : `${estado.jefe.entrenamientos}/4 entrenamientos · ${estado.jefe.seriesSemana}/60 series · premio ${estado.jefe.xpRecompensa} XP`}
      </p>

      {estado.cajaDisponible && (
        <button className="boton juego-caja" onClick={manejarCaja} disabled={abriendo}>
          🎁 Abrir caja sorpresa
        </button>
      )}
    </section>
  );
}
