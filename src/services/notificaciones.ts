import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { obtenerPreferenciaNotificaciones } from '@/storage/appStorage';

type TipoRecordatorio = 'tarea' | 'evento';

type DatosRecordatorio = {
  id: string;
  title: string;
  subject: string;
  date: string | Date;
  time: string;
};

type ResultadoProgramacion = {
  programadas: number;
  omitidas: number;
};

// Configurar el canal de notificaciones de Android.
export async function configurarCanalNotificaciones(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Notificaciones de UnivAgenda',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2F4B84',
    });
  }
}

// Solicitar permisos para mostrar notificaciones locales.
export async function solicitarPermisosNotificaciones(): Promise<boolean> {
  await configurarCanalNotificaciones();

  const permisosActuales =
    await Notifications.getPermissionsAsync();

  let estadoPermisos = permisosActuales.status;

  if (estadoPermisos !== 'granted') {
    const solicitud =
      await Notifications.requestPermissionsAsync();

    estadoPermisos = solicitud.status;
  }

  return estadoPermisos === 'granted';
}

// Construir la fecha y hora utilizando la zona horaria local.
function construirFechaHora(
  date: string | Date,
  time: string
): Date | null {
  const fechaTexto =
    date instanceof Date
      ? date.toISOString().slice(0, 10)
      : date.slice(0, 10);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaTexto)) {
    return null;
  }

  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return null;
  }

  const [year, month, day] = fechaTexto
    .split('-')
    .map(Number);

  const [hour, minute] = time.split(':').map(Number);

  const fechaHora = new Date(
    year,
    month - 1,
    day,
    hour,
    minute,
    0,
    0
  );

  // Comprobar que la fecha existe realmente.
  if (
    fechaHora.getFullYear() !== year ||
    fechaHora.getMonth() !== month - 1 ||
    fechaHora.getDate() !== day ||
    fechaHora.getHours() !== hour ||
    fechaHora.getMinutes() !== minute
  ) {
    return null;
  }

  return fechaHora;
}

// Crear un identificador único para cada recordatorio.
function obtenerIdentificador(
  tipo: TipoRecordatorio,
  id: string,
  anticipacion: number
): string {
  return `univagenda-${tipo}-${id}-${anticipacion}`;
}

// Cancelar los dos recordatorios de una tarea o evento.
export async function cancelarRecordatorios(
  tipo: TipoRecordatorio,
  id: string
): Promise<void> {
  const anticipaciones = [24, 1];

  for (const anticipacion of anticipaciones) {
    const identificador = obtenerIdentificador(
      tipo,
      id,
      anticipacion
    );

    try {
      await Notifications.cancelScheduledNotificationAsync(
        identificador
      );
    } catch (error) {
      console.warn(
        `No se pudo cancelar el recordatorio ${identificador}:`,
        error
      );
    }
  }
}

// Cancelar todos los recordatorios programados.
export async function cancelarTodosLosRecordatorios(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

// Programar los dos recordatorios de una tarea o evento.
async function programarRecordatorios(
  tipo: TipoRecordatorio,
  datos: DatosRecordatorio
): Promise<ResultadoProgramacion> {
  const preferencia =
    await obtenerPreferenciaNotificaciones();

  if (!preferencia) {
    return {
      programadas: 0,
      omitidas: 2,
    };
  }

  const permisos =
    await Notifications.getPermissionsAsync();

  if (permisos.status !== 'granted') {
    return {
      programadas: 0,
      omitidas: 2,
    };
  }

  const fechaHora = construirFechaHora(
    datos.date,
    datos.time
  );

  if (!fechaHora) {
    throw new Error(
      'La fecha o la hora del recordatorio no son válidas.'
    );
  }

  // Actualizar los recordatorios anteriores para evitar duplicados.
  await cancelarRecordatorios(tipo, datos.id);

  const recordatorios = [
    {
      horas: 24,
      titulo:
        tipo === 'tarea'
          ? 'Tarea próxima a vencer'
          : 'Evento próximo',
      mensaje:
        tipo === 'tarea'
          ? `Mañana debes entregar ${datos.title} (${datos.subject}).`
          : `Mañana tienes ${datos.title} (${datos.subject}).`,
    },
    {
      horas: 1,
      titulo:
        tipo === 'tarea'
          ? 'Tu tarea vence pronto'
          : 'Tu evento comienza pronto',
      mensaje:
        tipo === 'tarea'
          ? `En una hora vence ${datos.title} (${datos.subject}).`
          : `En una hora comienza ${datos.title} (${datos.subject}).`,
    },
  ];

  let programadas = 0;
  let omitidas = 0;

  for (const recordatorio of recordatorios) {
    const fechaAviso = new Date(
      fechaHora.getTime() -
        recordatorio.horas * 60 * 60 * 1000
    );

    // No programar avisos que ya pasaron.
    if (fechaAviso.getTime() <= Date.now()) {
      omitidas++;
      continue;
    }

    const identificador = obtenerIdentificador(
      tipo,
      datos.id,
      recordatorio.horas
    );

    await Notifications.scheduleNotificationAsync({
      identifier: identificador,
      content: {
        title: recordatorio.titulo,
        body: recordatorio.mensaje,
        sound: true,
        data: {
          tipo,
          id: datos.id,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fechaAviso,
      },
    });

    programadas++;
  }

  return {
    programadas,
    omitidas,
  };
}

// Programar recordatorios de una tarea.
export async function programarRecordatoriosTarea(
  tarea: {
    _id: string;
    title: string;
    subject: string;
    dueDate: string | Date;
    dueTime: string;
    completed: boolean;
  }
): Promise<ResultadoProgramacion> {
  if (tarea.completed) {
    await cancelarRecordatorios('tarea', tarea._id);

    return {
      programadas: 0,
      omitidas: 2,
    };
  }

  return programarRecordatorios('tarea', {
    id: tarea._id,
    title: tarea.title,
    subject: tarea.subject,
    date: tarea.dueDate,
    time: tarea.dueTime,
  });
}

// Programar recordatorios de un evento.
export async function programarRecordatoriosEvento(
  evento: {
    _id: string;
    title: string;
    subject: string;
    date: string | Date;
    time: string;
    status: string;
  }
): Promise<ResultadoProgramacion> {
  if (evento.status === 'Completada') {
    await cancelarRecordatorios('evento', evento._id);

    return {
      programadas: 0,
      omitidas: 2,
    };
  }

  return programarRecordatorios('evento', {
    id: evento._id,
    title: evento.title,
    subject: evento.subject,
    date: evento.date,
    time: evento.time,
  });
}
