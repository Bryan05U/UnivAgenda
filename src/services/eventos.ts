const API_URL = process.env.EXPO_PUBLIC_API_URL;

export type EstadoEvento = 'Próxima' | 'Pendiente' | 'Completada';

export type Evento = {
  _id: string;
  title: string;
  subject: string;
  date: string;
  time: string;
  status: EstadoEvento;
};

type DatosEvento = Omit<Evento, '_id'>;

const obtenerURL = () => {
  if (!API_URL) {
    throw new Error(
      'Falta configurar EXPO_PUBLIC_API_URL en el archivo .env'
    );
  }

  return API_URL;
};

async function solicitar<T>(
  ruta: string,
  metodo: string = 'GET',
  datos?: Partial<DatosEvento>
): Promise<T> {
  const respuesta = await fetch(`${obtenerURL()}${ruta}`, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
    },
    body: datos ? JSON.stringify(datos) : undefined,
  });

  const resultado = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(
      resultado.message || 'No se pudo completar la solicitud'
    );
  }

  return resultado as T;
}

// Consultar todos los eventos.
export const obtenerEventos = async (): Promise<Evento[]> => {
  return solicitar<Evento[]>('/api/eventos');
};

// Registrar un evento.
export const crearEvento = async (
  datos: DatosEvento
): Promise<Evento> => {
  const resultado = await solicitar<{ evento: Evento }>(
    '/api/eventos',
    'POST',
    datos
  );

  return resultado.evento;
};

// Actualizar un evento.
export const actualizarEvento = async (
  id: string,
  datos: Partial<DatosEvento>
): Promise<Evento> => {
  const resultado = await solicitar<{ evento: Evento }>(
    `/api/eventos/${id}`,
    'PUT',
    datos
  );

  return resultado.evento;
};

// Eliminar un evento.
export const eliminarEvento = async (id: string): Promise<void> => {
  await solicitar<{ message: string }>(
    `/api/eventos/${id}`,
    'DELETE'
  );
};
