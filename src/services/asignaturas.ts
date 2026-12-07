const API_URL = process.env.EXPO_PUBLIC_API_URL;

export type Asignatura = {
  _id: string;
  name: string;
  code: string;
  teacher: string;
  day: string;
  time: string;
  room: string;
};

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
  datos?: Partial<Asignatura>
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

// Consultar todas las asignaturas
export const obtenerAsignaturas = async (): Promise<Asignatura[]> => {
  return solicitar<Asignatura[]>('/api/asignaturas');
};

// Registrar una asignatura
export const crearAsignatura = async (
  datos: Omit<Asignatura, '_id'>
): Promise<Asignatura> => {
  const resultado = await solicitar<{ asignatura: Asignatura }>(
    '/api/asignaturas',
    'POST',
    datos
  );

  return resultado.asignatura;
};

// Actualizar una asignatura
export const actualizarAsignatura = async (
  id: string,
  datos: Partial<Asignatura>
): Promise<Asignatura> => {
  const resultado = await solicitar<{ asignatura: Asignatura }>(
    `/api/asignaturas/${id}`,
    'PUT',
    datos
  );

  return resultado.asignatura;
};

// Eliminar una asignatura
export const eliminarAsignatura = async (id: string): Promise<void> => {
  await solicitar<{ message: string }>(
    `/api/asignaturas/${id}`,
    'DELETE'
  );
};
