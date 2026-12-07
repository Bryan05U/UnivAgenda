const API_URL = process.env.EXPO_PUBLIC_API_URL;

export type Tarea = {
  _id: string;
  title: string;
  subject: string;
  details: string;
  dueDate: string;
  dueTime: string;
  completed: boolean;
  imageUrl?: string | null;
};

type DatosTarea = Omit<Tarea, '_id'>;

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
  datos?: Partial<DatosTarea>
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

export const obtenerTareas = async (): Promise<Tarea[]> => {
  return solicitar<Tarea[]>('/api/tareas');
};

export const crearTarea = async (
  datos: DatosTarea
): Promise<Tarea> => {
  const resultado = await solicitar<{ tarea: Tarea }>(
    '/api/tareas',
    'POST',
    datos
  );

  return resultado.tarea;
};

export const actualizarTarea = async (
  id: string,
  datos: Partial<DatosTarea>
): Promise<Tarea> => {
  const resultado = await solicitar<{ tarea: Tarea }>(
    `/api/tareas/${id}`,
    'PUT',
    datos
  );

  return resultado.tarea;
};

export const eliminarTarea = async (
  id: string
): Promise<void> => {
  await solicitar<{ message: string }>(
    `/api/tareas/${id}`,
    'DELETE'
  );
};
