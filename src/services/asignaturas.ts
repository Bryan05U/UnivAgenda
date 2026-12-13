import { solicitarAPI } from '@/services/api';

export type Asignatura = {
  _id: string;
  name: string;
  code: string;
  teacher: string;
  day: string;
  time: string;
  room: string;
};

// Consultar todas las asignaturas del usuario autenticado.
export const obtenerAsignaturas = async (): Promise<Asignatura[]> => {
  return solicitarAPI<Asignatura[]>('/api/asignaturas');
};

// Registrar una asignatura.
export const crearAsignatura = async (
  datos: Omit<Asignatura, '_id'>
): Promise<Asignatura> => {
  const resultado = await solicitarAPI<{ asignatura: Asignatura }>(
    '/api/asignaturas',
    {
      metodo: 'POST',
      datos,
    }
  );

  return resultado.asignatura;
};

// Actualizar una asignatura.
export const actualizarAsignatura = async (
  id: string,
  datos: Partial<Asignatura>
): Promise<Asignatura> => {
  const resultado = await solicitarAPI<{ asignatura: Asignatura }>(
    `/api/asignaturas/${id}`,
    {
      metodo: 'PUT',
      datos,
    }
  );

  return resultado.asignatura;
};

// Eliminar una asignatura.
export const eliminarAsignatura = async (
  id: string
): Promise<void> => {
  await solicitarAPI<{ message: string }>(
    `/api/asignaturas/${id}`,
    {
      metodo: 'DELETE',
    }
  );
};
