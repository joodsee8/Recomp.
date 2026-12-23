import { AdamAvatar } from '../adam/AdamAvatar';
import type { OpcionChat } from '../../types/api';
import './MensajeBurbuja.css';

export interface Mensaje {
  id: string;
  autor: 'usuario' | 'ia';
  texto: string;
  hora: string;
  opciones?: OpcionChat[];
  opcionesUsadas?: boolean;
}

interface Props {
  mensaje: Mensaje;
  onOpcion?: (mensajeId: string, opcion: OpcionChat) => void;
  opcionesDeshabilitadas?: boolean;
}

export function MensajeBurbuja({ mensaje, onOpcion, opcionesDeshabilitadas }: Props) {
  const esUsuario = mensaje.autor === 'usuario';
  const mostrarOpciones = !esUsuario && mensaje.opciones && mensaje.opciones.length > 0 && !mensaje.opcionesUsadas;
  return (
    <div className={`burbuja-fila${esUsuario ? ' burbuja-fila--usuario' : ''}`}>
      {!esUsuario && <AdamAvatar tamano={32} className="burbuja-avatar" />}
      <div className="burbuja-columna">
        <div className={`burbuja${esUsuario ? ' burbuja--usuario' : ' burbuja--ia'}`}>
          <p>{mensaje.texto}</p>
          <span className="burbuja-hora dato-numerico">{mensaje.hora}</span>
        </div>
        {mostrarOpciones && (
          <div className="burbuja-opciones">
            {mensaje.opciones!.map((opcion) => (
              <button
                key={opcion.etiqueta}
                type="button"
                className="burbuja-opcion"
                disabled={opcionesDeshabilitadas}
                onClick={() => onOpcion?.(mensaje.id, opcion)}
              >
                {opcion.etiqueta}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
