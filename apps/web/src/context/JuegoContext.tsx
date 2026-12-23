import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { EstadoJuego, PremioCaja } from '../types/api';
import * as juegoService from '../services/juego.service';
import { celebrarXp, celebrarCaja } from '../utils/celebracion';

interface JuegoContexto {
  estado: EstadoJuego | null;
  sincronizar: () => Promise<void>;
  abrirCaja: () => Promise<PremioCaja | null>;
}

const Contexto = createContext<JuegoContexto>({
  estado: null,
  sincronizar: async () => {},
  abrirCaja: async () => null
});

export function JuegoProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoJuego | null>(null);
  const sincronizando = useRef(false);

  const sincronizar = useCallback(async () => {
    if (sincronizando.current) return;
    sincronizando.current = true;
    try {
      const nuevo = await juegoService.sincronizar();
      setEstado(nuevo);
      celebrarXp(nuevo.eventosNuevos, nuevo.subioDeNivel);
    } catch {
      // el juego nunca bloquea la app
    } finally {
      sincronizando.current = false;
    }
  }, []);

  const abrirCaja = useCallback(async (): Promise<PremioCaja | null> => {
    try {
      const respuesta = await juegoService.abrirCaja();
      setEstado(respuesta);
      celebrarCaja(respuesta.premioCaja.etiqueta, respuesta.premioCaja.xp);
      return respuesta.premioCaja;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    void sincronizar();
  }, [sincronizar]);

  return <Contexto.Provider value={{ estado, sincronizar, abrirCaja }}>{children}</Contexto.Provider>;
}

export function useJuego(): JuegoContexto {
  return useContext(Contexto);
}
