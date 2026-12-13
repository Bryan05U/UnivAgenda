import { solicitarAPI } from '@/services/api';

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

// Consultar todos los eventos del usuario autenticado.
export const obtenerEventos = async (): Promise<Evento[]> => {
  return solicitarAPI<Evento[]>('/api/eventos');
};

// Registrar un evento.
export const crearEvento = async (
  datos: DatosEvento
): Promise<Evento> => {
  const resultado = await solicitarAPI<{ evento: Evento }>(
    '/api/eventos',
    {
      metodo: 'POST',
      datos,
    }
  );

  return resultado.evento;
};

// Actualizar un evento.
export const actualizarEvento = async (
  id: string,
  datos: Partial<DatosEvento>
): Promise<Evento> => {
  const resultado = await solicitarAPI<{ evento: Evento }>(
    `/api/eventos/${id}`,
    {
      metodo: 'PUT',
      datos,
    }
  );

  return resultado.evento;
};

// Eliminar un evento.
export const eliminarEvento = async (
  id: string
): Promise<void> => {
  await solicitarAPI<{ message: string }>(
    `/api/eventos/${id}`,
    {
      metodo: 'DELETE',
    }
  );
};
