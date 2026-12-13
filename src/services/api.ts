import { obtenerToken } from '@/storage/appStorage';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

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

  const respuesta = await fetch(`${obtenerURL()}${ruta}`, {
    method: metodo,
    headers,
    body: datos
      ? formulario
        ? (datos as FormData)
        : JSON.stringify(datos)
      : undefined,
  });

  const resultado = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    throw new Error(
      resultado?.message || 'No se pudo completar la solicitud.'
    );
  }

  return resultado as T;
}
