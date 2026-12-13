import { obtenerToken } from '@/storage/appStorage';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const TIEMPO_LIMITE = 15000;

const obtenerURL = () => {
  if (!API_URL) {
    throw new Error(
      'Falta configurar EXPO_PUBLIC_API_URL en el archivo .env'
    );
  }

  return API_URL;
};

type OpcionesSolicitud = {
  metodo?: string;
  datos?: unknown;
  token?: boolean;
  formulario?: boolean;
};

export async function solicitarAPI<T>(
  ruta: string,
  opciones: OpcionesSolicitud = {}
): Promise<T> {
  const {
    metodo = 'GET',
    datos,
    token = true,
    formulario = false,
  } = opciones;

  const headers: Record<string, string> = {};

  if (!formulario) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    const authToken = await obtenerToken();

    if (!authToken) {
      throw new Error(
        'Tu sesión ha expirado. Inicia sesión nuevamente.'
      );
    }

    headers.Authorization = `Bearer ${authToken}`;
  }

  const controller = new AbortController();

  const tiempoLimite = setTimeout(() => {
    controller.abort();
  }, TIEMPO_LIMITE);

  let respuesta: Response;

  try {
    respuesta = await fetch(`${obtenerURL()}${ruta}`, {
      method: metodo,
      headers,
      body: datos
        ? formulario
          ? (datos as FormData)
          : JSON.stringify(datos)
        : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(
        'La solicitud tardó demasiado. Inténtalo nuevamente.'
      );
    }

    throw new Error(
      'No se pudo conectar con el servidor. Comprueba tu conexión a internet e inténtalo nuevamente.'
    );
  } finally {
    clearTimeout(tiempoLimite);
  }

  let resultado: any = null;

  try {
    const texto = await respuesta.text();

    if (texto.trim()) {
      resultado = JSON.parse(texto);
    }
  } catch {
    if (respuesta.ok) {
      throw new Error(
        'El servidor devolvió una respuesta no válida. Inténtalo nuevamente.'
      );
    }
  }

  if (!respuesta.ok) {
    if (respuesta.status === 401) {
      throw new Error(
        'Tu sesión ha expirado. Inicia sesión nuevamente.'
      );
    }

    if (respuesta.status === 403) {
      throw new Error(
        resultado?.message ||
          'No tienes permiso para realizar esta acción.'
      );
    }

    throw new Error(
      resultado?.message ||
        'No se pudo completar la solicitud. Inténtalo nuevamente.'
    );
  }

  return resultado as T;
}
