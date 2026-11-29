/**
 * apiClient.ts
 * ------------
 * Wrapper delgado sobre fetch. Todo lo que necesita cada *.service.ts:
 * agrega el header Authorization automáticamente si hay token guardado,
 * parsea el JSON de respuesta, y si el backend respondió con
 * { error: "mensaje" } (ver errorHandler.middleware.ts del backend) lo
 * convierte en una excepción ApiError con el mensaje real del servidor en
 * vez de un genérico "Failed to fetch".
 *
 * Además, tres defensas que antes no tenía:
 * - Timeout de 15 s: si la API está fría (Render) la petición no se queda
 *   colgada para siempre; se rechaza con un 408 claro.
 * - JSON.parse protegido: si un proxy o el hosting devuelve HTML de error
 *   en vez de JSON, no revienta con SyntaxError.
 * - 401 global: si el token expiró a mitad de sesión, se borra y se manda
 *   al login (antes cada pantalla mostraba su propio error).
 */

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

const CLAVE_TOKEN = 'recomp_token';

/** La API en plan gratuito tarda en despertar; 15 s es el límite razonable. */
const TIMEOUT_MS = 15000;

export class ApiError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export function guardarToken(token: string): void {
  localStorage.setItem(CLAVE_TOKEN, token);
}

export function obtenerToken(): string | null {
  return localStorage.getItem(CLAVE_TOKEN);
}

export function borrarToken(): void {
  localStorage.removeItem(CLAVE_TOKEN);
}

interface OpcionesRequest {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
}

function parsearJsonSeguro(texto: string): unknown {
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch {
    // El servidor (o un proxy) devolvió algo que no es JSON, típicamente
    // una página HTML de error. No hay mensaje útil que extraer.
    return null;
  }
}

function manejarNoAutorizado(): void {
  // No redirigir si ya se está en login/registro: ahí el 401 significa
  // "credenciales incorrectas" y la pantalla debe mostrar el error.
  const ruta = window.location.pathname;
  if (ruta.startsWith('/login') || ruta.startsWith('/registro')) return;
  borrarToken();
  window.location.assign('/login');
}

export async function apiRequest<T>(ruta: string, opciones: OpcionesRequest = {}): Promise<T> {
  const token = obtenerToken();

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const controlador = new AbortController();
  const temporizador = window.setTimeout(() => controlador.abort(), TIMEOUT_MS);

  let respuesta: Response;
  try {
    respuesta = await fetch(`${BASE_URL}${ruta}`, {
      method: opciones.method ?? 'GET',
      headers,
      body: opciones.body !== undefined ? JSON.stringify(opciones.body) : undefined,
      signal: controlador.signal
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError(408, 'El servidor tardó demasiado en responder. Inténtalo de nuevo.');
    }
    throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa tu conexión.');
  } finally {
    window.clearTimeout(temporizador);
  }

  // 204 No Content u otras respuestas sin cuerpo
  const texto = await respuesta.text();
  const datos = parsearJsonSeguro(texto) as { error?: string } | null;

  if (!respuesta.ok) {
    if (respuesta.status === 401) manejarNoAutorizado();
    const mensaje = datos?.error ?? `Error ${respuesta.status}`;
    throw new ApiError(respuesta.status, mensaje);
  }

  return datos as T;
}
