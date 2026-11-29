import { obtenerToken } from './apiClient';

// Misma base que apiClient.ts (no la exporta): el CSV se descarga con fetch
// directo porque apiRequest espera JSON.
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

/** Descarga el historial como recomp-historial.csv. */
export async function exportarCsv(desde: string, hasta: string): Promise<void> {
  const token = obtenerToken();
  const params = new URLSearchParams({ formato: 'csv', desde, hasta });
  const respuesta = await fetch(`${BASE_URL}/historial/exportar?${params.toString()}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  if (!respuesta.ok) {
    throw new Error(`No se pudo exportar el historial (error ${respuesta.status})`);
  }
  const blob = await respuesta.blob();
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = 'recomp-historial.csv';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}
