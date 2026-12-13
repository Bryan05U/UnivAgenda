import { solicitarAPI } from '@/services/api';
import { File } from 'expo-file-system';

export type Prioridad = 'baja' | 'media' | 'alta';

export type Tarea = {
  _id: string;
  title: string;
  subject: string;
  details: string;
  dueDate: string;
  dueTime: string;
  priority?: Prioridad;
  completed: boolean;
  imageUrl?: string | null;
};

type DatosTarea = Omit<Tarea, '_id'>;

// Consultar todas las tareas del usuario autenticado.
export const obtenerTareas = async (): Promise<Tarea[]> => {
  return solicitarAPI<Tarea[]>('/api/tareas');
};

// Crear una tarea.
export const crearTarea = async (
  datos: DatosTarea
): Promise<Tarea> => {
  const resultado = await solicitarAPI<{ tarea: Tarea }>(
    '/api/tareas',
    {
      metodo: 'POST',
      datos,
    }
  );

  return resultado.tarea;
};

// Actualizar una tarea.
export const actualizarTarea = async (
  id: string,
  datos: Partial<DatosTarea>
): Promise<Tarea> => {
  const resultado = await solicitarAPI<{ tarea: Tarea }>(
    `/api/tareas/${id}`,
    {
      metodo: 'PUT',
      datos,
    }
  );

  return resultado.tarea;
};

// Eliminar una tarea.
export const eliminarTarea = async (
  id: string
): Promise<void> => {
  await solicitarAPI<{ message: string }>(
    `/api/tareas/${id}`,
    {
      metodo: 'DELETE',
    }
  );
};

/**
 * Envía una fotografía del dispositivo a la API.
 * El backend la almacena en Cloudinary y devuelve una URL HTTPS.
 */
export const subirImagenTarea = async (
  uri: string
): Promise<string> => {
  const nombreArchivo = uri.split('/').pop() || 'fotografia.jpg';

  const archivo = new File(uri);
  const formulario = new FormData();

  formulario.append('imagen', archivo, nombreArchivo);

  const resultado = await solicitarAPI<{ imageUrl: string }>(
    '/api/tareas/imagen',
    {
      metodo: 'POST',
      datos: formulario,
      formulario: true,
    }
  );

  if (!resultado.imageUrl) {
    throw new Error(
      'Cloudinary no devolvió la dirección de la fotografía.'
    );
  }

  return resultado.imageUrl;
};
