import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import {
  actualizarEvento,
  crearEvento,
  eliminarEvento,
  obtenerEventos,
  type EstadoEvento,
  type Evento,
} from '@/services/eventos';
import {
  cancelarRecordatorios,
  programarRecordatoriosEvento,
} from '@/services/notificaciones';
import { loadData, StorageKeys } from '@/storage/appStorage';

const colors = Colors.light;

type CalendarEvents = Record<
  number,
  {
    id: string;
    title: string;
    subject: string;
    time: string;
    status: EstadoEvento;
  }[]
>;

type EventFormErrors = {
  title?: string;
  subject?: string;
  date?: string;
  time?: string;
};

const initialEvents: CalendarEvents = {
  24: [
    {
      id: '1',
      title: 'Informe de Biología',
      subject: 'Actividad · Biología',
      time: '10:00',
      status: 'Pendiente',
    },
  ],
  26: [
    {
      id: '2',
      title: 'Prueba de Matemáticas',
      subject: 'Evaluación · Matemáticas',
      time: '08:30',
      status: 'Próxima',
    },
  ],
  27: [
    {
      id: '3',
      title: 'Lectura capítulo 3',
      subject: 'Actividad · Historia',
      time: '14:00',
      status: 'Completada',
    },
  ],
};

const weekdays = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

const monthFormatter = new Intl.DateTimeFormat('es-CL', {
  month: 'long',
  year: 'numeric',
});

function obtenerFechaISO(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day, 12)).toISOString();
}

function convertirFechaAPI(fecha: string): string {
  const partes = fecha.split('/');

  if (partes.length !== 3) {
    throw new Error('La fecha debe tener formato DD/MM/AAAA.');
  }

  const [dia, mes, anio] = partes.map(Number);
  const fechaValida = new Date(Date.UTC(anio, mes - 1, dia));

  if (
    !dia ||
    !mes ||
    !anio ||
    fechaValida.getUTCDate() !== dia ||
    fechaValida.getUTCMonth() !== mes - 1 ||
    fechaValida.getUTCFullYear() !== anio
  ) {
    throw new Error('Ingresa una fecha válida en formato DD/MM/AAAA.');
  }

  return fechaValida.toISOString();
}

function convertirFechaPantalla(fecha: string): string {
  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) {
    return '';
  }

  const dia = String(valor.getUTCDate()).padStart(2, '0');
  const mes = String(valor.getUTCMonth() + 1).padStart(2, '0');
  const anio = valor.getUTCFullYear();

  return `${dia}/${mes}/${anio}`;
}

function convertirFechaTexto(fecha: string): Date | null {
  const partes = fecha.split('/');

  if (partes.length !== 3) {
    return null;
  }

  const [dia, mes, anio] = partes.map(Number);

  if (!dia || !mes || !anio) {
    return null;
  }

  const resultado = new Date(Date.UTC(anio, mes - 1, dia));

  if (
    resultado.getUTCDate() !== dia ||
    resultado.getUTCMonth() !== mes - 1 ||
    resultado.getUTCFullYear() !== anio
  ) {
    return null;
  }

  return resultado;
}

function obtenerFechaPicker(fecha: string): Date {
  const fechaValida = convertirFechaTexto(fecha);

  if (!fechaValida) {
    return new Date();
  }

  return new Date(
    fechaValida.getUTCFullYear(),
    fechaValida.getUTCMonth(),
    fechaValida.getUTCDate(),
    12
  );
}

function formatearFechaPicker(fecha: Date): string {
  const dia = String(fecha.getDate()).padStart(2, '0');
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const anio = fecha.getFullYear();

  return `${dia}/${mes}/${anio}`;
}

function obtenerFechaHora(hora: string): Date {
  const [horas, minutos] = hora.split(':').map(Number);
  const fecha = new Date();

  fecha.setHours(
    Number.isNaN(horas) ? 12 : horas,
    Number.isNaN(minutos) ? 0 : minutos,
    0,
    0
  );

  return fecha;
}

function formatearHoraPicker(fecha: Date): string {
  const horas = String(fecha.getHours()).padStart(2, '0');
  const minutos = String(fecha.getMinutes()).padStart(2, '0');

  return `${horas}:${minutos}`;
}

function obtenerCantidadDias(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function coincideFecha(
  event: Evento,
  year: number,
  month: number,
  day: number
) {
  const fecha = new Date(event.date);

  return (
    fecha.getUTCFullYear() === year &&
    fecha.getUTCMonth() === month &&
    fecha.getUTCDate() === day
  );
}

function obtenerDiaEvento(event: Evento) {
  return new Date(event.date).getUTCDate();
}

export default function CalendarScreen() {
  const ahora = new Date();

  const [viewMonth, setViewMonth] = useState(
    new Date(ahora.getFullYear(), ahora.getMonth(), 1)
  );
  const [selectedDay, setSelectedDay] = useState(ahora.getDate());

  const [calendarEvents, setCalendarEvents] = useState<Evento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Evento | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newStatus, setNewStatus] =
    useState<EstadoEvento>('Pendiente');

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [formErrors, setFormErrors] = useState<EventFormErrors>({});

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();

  const monthName =
    monthFormatter.format(viewMonth).charAt(0).toUpperCase() +
    monthFormatter.format(viewMonth).slice(1);

  const cantidadDias = obtenerCantidadDias(year, month);

  const firstDayOffset =
    (new Date(year, month, 1).getDay() + 6) % 7;

  const days = [
    ...Array(firstDayOffset).fill(null),
    ...Array.from({ length: cantidadDias }, (_, index) => index + 1),
  ];

  const selectedEvents = calendarEvents.filter((event) =>
    coincideFecha(event, year, month, selectedDay)
  );

  const eventDays = new Set(
    calendarEvents
      .filter((event) => {
        const fecha = new Date(event.date);

        return (
          fecha.getUTCFullYear() === year &&
          fecha.getUTCMonth() === month
        );
      })
      .map(obtenerDiaEvento)
  );

  const totalEvents = calendarEvents.length;

  const closePickers = () => {
    setShowDatePicker(false);
    setShowTimePicker(false);
  };

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      let eventos = await obtenerEventos();

      if (eventos.length === 0) {
        const storedEvents = await loadData<CalendarEvents>(
          StorageKeys.calendarEvents,
          initialEvents
        );

        const eventosLocales = Object.entries(storedEvents).flatMap(
          ([day, activities]) =>
            activities.map((event) => ({
              title: event.title,
              subject: event.subject,
              date: obtenerFechaISO(2026, 10, Number(day)),
              time: event.time,
              status: event.status,
            }))
        );

        for (const event of eventosLocales) {
          await crearEvento(event);
        }

        if (eventosLocales.length > 0) {
          eventos = await obtenerEventos();
        }
      }
      // Sincronizar los recordatorios de los eventos existentes.
      for (const evento of eventos) {
        await actualizarNotificacionEvento(evento);
      }
      setCalendarEvents(eventos);
      
    } catch {
      setCalendarEvents([]);
      setError(
        'No pudimos cargar las actividades. Comprueba tu conexión e inténtalo nuevamente.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  async function actualizarNotificacionEvento(evento: Evento) {
    try {
      await programarRecordatoriosEvento({
        ...evento,
        subject: evento.subject.replace(
          /^(Actividad|Evaluación) · /,
          ''
        ),
      });
    } catch (error) {
      console.warn(
        'No se pudo actualizar el recordatorio del evento:',
        error
      );
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadEvents();
    }, [loadEvents])
  );

  function changeMonth(direction: number) {
    const newMonth = new Date(year, month + direction, 1);
    const maxDay = obtenerCantidadDias(
      newMonth.getFullYear(),
      newMonth.getMonth()
    );

    setViewMonth(newMonth);
    setSelectedDay((current) => Math.min(current, maxDay));
  }

  function openModal() {
    closePickers();
    setEditingEvent(null);
    setNewTitle('');
    setNewSubject('');
    setNewDate(
      convertirFechaPantalla(
        obtenerFechaISO(year, month, selectedDay)
      )
    );
    setNewTime('');
    setNewStatus('Pendiente');
    setFormErrors({});
    setModalVisible(true);
  }

  function openEditModal(event: Evento) {
    closePickers();
    setEditingEvent(event);
    setNewTitle(event.title);

    setNewSubject(
      event.subject.replace(/^(Actividad|Evaluación) · /, '')
    );

    setNewDate(convertirFechaPantalla(event.date));
    setNewTime(event.time);
    setNewStatus(event.status);
    setFormErrors({});
    setModalVisible(true);
  }

  function validateEventForm() {
    const errors: EventFormErrors = {};

    const title = newTitle.trim();
    const subject = newSubject.trim();
    const date = newDate.trim();
    const time = newTime.trim();

    if (!title) {
      errors.title = 'Este campo es obligatorio.';
    }

    if (!subject) {
      errors.subject = 'Este campo es obligatorio.';
    }

    if (!date) {
      errors.date = 'La fecha es obligatoria.';
    } else if (!convertirFechaTexto(date)) {
      errors.date =
        'Ingresa una fecha válida en formato DD/MM/AAAA.';
    }

    if (!time) {
      errors.time = 'Este campo es obligatorio.';
    } else if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      errors.time =
        'Ingresa una hora válida entre 00:00 y 23:59 (HH:MM).';
    }

    setFormErrors(errors);

    return Object.keys(errors).length === 0;
  }

  function handleDateChange(_event: unknown, selectedDate?: Date) {
    if (selectedDate) {
      setNewDate(formatearFechaPicker(selectedDate));

      if (formErrors.date) {
        setFormErrors((current) => ({
          ...current,
          date: undefined,
        }));
      }
    }

    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
  }

  function handleTimeChange(_event: unknown, selectedDate?: Date) {
    if (selectedDate) {
      setNewTime(formatearHoraPicker(selectedDate));

      if (formErrors.time) {
        setFormErrors((current) => ({
          ...current,
          time: undefined,
        }));
      }
    }

    if (Platform.OS === 'android') {
      setShowTimePicker(false);
    }
  }

  async function addEvent() {
    if (!validateEventForm()) {
      return;
    }

    closePickers();

    try {
      setSaving(true);

      const fechaISO = convertirFechaAPI(newDate.trim());
      const fechaSeleccionada = new Date(fechaISO);

      const prefijo = editingEvent
        ? editingEvent.subject.match(/^(Actividad|Evaluación) · /)?.[1] ??
          'Actividad'
        : 'Actividad';

      const datosEvento = {
        title: newTitle.trim(),
        subject: `${prefijo} · ${newSubject.trim()}`,
        date: fechaISO,
        time: newTime.trim(),
        status: newStatus,
      };

      if (editingEvent) {
        const actualizado = await actualizarEvento(
          editingEvent._id,
          datosEvento
        );

        setCalendarEvents((current) =>
          current.map((event) =>
            event._id === editingEvent._id ? actualizado : event
          )
        );
        await actualizarNotificacionEvento(actualizado);
        Alert.alert(
          '¡Actividad actualizada!',
          'Los cambios se guardaron correctamente.'
        );
      } else {
        const nuevoEvento = await crearEvento(datosEvento);

        setCalendarEvents((current) => [...current, nuevoEvento]);
        await actualizarNotificacionEvento(nuevoEvento);
        Alert.alert(
          '¡Actividad agregada!',
          'La actividad se guardó correctamente.'
        );
      }

      setViewMonth(
        new Date(
          fechaSeleccionada.getUTCFullYear(),
          fechaSeleccionada.getUTCMonth(),
          1
        )
      );
      setSelectedDay(fechaSeleccionada.getUTCDate());

      setModalVisible(false);
      setEditingEvent(null);
      setFormErrors({});
    } catch {
      Alert.alert(
        editingEvent ? 'No se pudo actualizar' : 'No se pudo guardar',
        'No se pudieron guardar los cambios. Comprueba tu conexión e inténtalo nuevamente.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleEventStatus(event: Evento) {
    const nuevoEstado: EstadoEvento =
      event.status === 'Completada'
        ? 'Pendiente'
        : 'Completada';

    try {
      const actualizado = await actualizarEvento(event._id, {
        status: nuevoEstado,
      });

      setCalendarEvents((current) =>
        current.map((item) =>
          item._id === event._id ? actualizado : item
        )
      );
      await actualizarNotificacionEvento(actualizado);
    } catch {
      Alert.alert(
        'No se pudo actualizar',
        'No se pudieron actualizar los cambios. Comprueba tu conexión e inténtalo nuevamente.'
      );
    }
  }

  function deleteEvent(event: Evento) {
    Alert.alert(
      'Eliminar actividad',
      '¿Estás seguro de que deseas eliminar esta actividad?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeletingId(event._id);

              await eliminarEvento(event._id);

              setCalendarEvents((current) =>
                current.filter((item) => item._id !== event._id)
              );

              try {
                await cancelarRecordatorios('evento', event._id);
              } catch (error) {
                console.warn(
                  'No se pudieron cancelar los recordatorios del evento:',
                  error
                );
              }

            } catch {
              Alert.alert(
                'No se pudo eliminar',
                'No se pudo eliminar la actividad. Comprueba tu conexión e inténtalo nuevamente.'
              );
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
  }

  function getStatusStyle(status: EstadoEvento) {
    if (status === 'Completada') {
      return {
        backgroundColor: colors.completedBackground,
        color: colors.completedText,
      };
    }

    if (status === 'Próxima') {
      return {
        backgroundColor: colors.upcomingBackground,
        color: colors.primary,
      };
    }

    return {
      backgroundColor: colors.pendingBackground,
      color: colors.text,
    };
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.pageHeader}>
          <Text style={styles.title}>Mi calendario</Text>
          <Text style={styles.subtitle}>
            Organiza tus actividades y evaluaciones.
          </Text>
        </View>

        <View style={styles.monthHeader}>
          <View style={styles.monthNavigation}>
            <Pressable
              style={styles.monthArrow}
              onPress={() => changeMonth(-1)}
              accessibilityRole="button"
              accessibilityLabel="Mes anterior"
            >
              <Text style={styles.monthArrowText}>‹</Text>
            </Pressable>

            <View style={styles.monthInfo}>
              <Text style={styles.monthTitle}>{monthName}</Text>
              <Text style={styles.monthSubtitle}>
                {loading || !!error
                  ? '— actividades registradas'
                  : `${totalEvents} ${
                      totalEvents === 1
                        ? 'actividad registrada'
                        : 'actividades registradas'
                    }`}
              </Text>
            </View>

            <Pressable
              style={styles.monthArrow}
              onPress={() => changeMonth(1)}
              accessibilityRole="button"
              accessibilityLabel="Mes siguiente"
            >
              <Text style={styles.monthArrowText}>›</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.calendarCard}>
          <View style={styles.weekdays}>
            {weekdays.map((day) => (
              <Text key={day} style={styles.weekday}>
                {day}
              </Text>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {days.map((day, index) => {
              if (day === null) {
                return (
                  <View
                    key={`empty-${index}`}
                    style={styles.dayCell}
                  />
                );
              }

              const isSelected = selectedDay === day;
              const hasEvents = eventDays.has(day);

              return (
                <Pressable
                  key={day}
                  style={[
                    styles.dayCell,
                    isSelected && styles.selectedDay,
                  ]}
                  onPress={() => setSelectedDay(day)}
                  accessibilityRole="button"
                  accessibilityLabel={`Día ${day}${hasEvents ? ', tiene actividades' : ''}`}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isSelected && styles.selectedDayText,
                    ]}
                  >
                    {day}
                  </Text>

                  {hasEvents && (
                    <View
                      style={[
                        styles.eventDot,
                        isSelected && styles.selectedEventDot,
                      ]}
                    />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={styles.legendDot} />
            <Text style={styles.legendText}>Con actividades</Text>
          </View>

          <View style={styles.legendItem}>
            <View style={styles.selectedLegendDot} />
            <Text style={styles.legendText}>Día seleccionado</Text>
          </View>
        </View>

        <View style={styles.eventsHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              {selectedDay} de {monthName.split(' ')[0]}
            </Text>
            <Text style={styles.sectionSubtitle}>
              {selectedEvents.length === 1
                ? '1 actividad'
                : `${selectedEvents.length} actividades`}
            </Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.emptyText}>
              Cargando actividades...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              No se pudo cargar el calendario
            </Text>
            <Text style={[styles.emptyText, styles.errorText]}>
              {error}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={loadEvents}
            >
              <Text style={styles.retryButtonText}>
                Reintentar
              </Text>
            </Pressable>
          </View>
        ) : selectedEvents.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              No hay actividades
            </Text>
            <Text style={styles.emptyText}>
              Este día está libre. Puedes agregar una actividad.
            </Text>
          </View>
        ) : (
          selectedEvents.map((event) => {
            const statusStyle = getStatusStyle(event.status);
            const deleting = deletingId === event._id;

            return (
              <View key={event._id} style={styles.eventCard}>
                <View style={styles.eventTop}>
                  <View style={styles.eventTimeContainer}>
                    <Text style={styles.eventTime}>
                      {event.time}
                    </Text>
                  </View>

                  <View style={styles.eventInfo}>
                    <Text style={styles.eventTitle}>
                      {event.title}
                    </Text>

                    <Text style={styles.eventSubject}>
                      {event.subject}
                    </Text>

                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: statusStyle.backgroundColor,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          { color: statusStyle.color },
                        ]}
                      >
                        {event.status}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.eventActions}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.completeButton,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => toggleEventStatus(event)}
                    disabled={deletingId !== null || saving}
                    accessibilityRole="button"
                    accessibilityLabel={
                      event.status === 'Completada'
                        ? 'Marcar como pendiente'
                        : 'Marcar como completada'
                    }
                  >
                    <Text style={styles.completeButtonText}>
                      {event.status === 'Completada'
                        ? 'Marcar pendiente'
                        : 'Marcar completada'}
                    </Text>
                  </Pressable>

                  <View style={styles.iconActions}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.editButton,
                        pressed && styles.pressed,
                      ]}
                      onPress={() => openEditModal(event)}
                      disabled={deletingId !== null || saving}
                      accessibilityRole="button"
                      accessibilityLabel={`Editar ${event.title}`}
                      hitSlop={6}
                    >
                      <Feather
                        name="edit-2"
                        size={19}
                        color={colors.primary}
                      />
                    </Pressable>

                    <Pressable
                      style={({ pressed }) => [
                        styles.deleteButton,
                        pressed && styles.pressed,
                      ]}
                      onPress={() => deleteEvent(event)}
                      disabled={deletingId !== null || saving}
                      accessibilityRole="button"
                      accessibilityLabel={`Eliminar ${event.title}`}
                      hitSlop={6}
                    >
                      {deleting ? (
                        <ActivityIndicator
                          size="small"
                          color={colors.overdueText}
                        />
                      ) : (
                        <Feather
                          name="trash-2"
                          size={19}
                          color={colors.overdueText}
                        />
                      )}
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          })
        )}

        <Pressable
          style={({ pressed }) => [
            styles.addButton,
            pressed && styles.pressed,
            (loading || !!error) && styles.disabledButton,
          ]}
          onPress={openModal}
          disabled={loading || !!error}
        >
          <Text style={styles.addButtonText}>
            + Agregar actividad
          </Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!saving) {
            closePickers();
            setModalVisible(false);
            setEditingEvent(null);
          }
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.modalTitle}>
                {editingEvent ? 'Editar actividad' : 'Nueva actividad'}
              </Text>

              <Text style={styles.modalSubtitle}>
                {editingEvent
                  ? 'Modifica los datos de tu actividad.'
                  : 'Completa los datos de tu actividad.'}
              </Text>

              <Text style={styles.inputLabel}>Título</Text>
              <TextInput
                style={[
                  styles.input,
                  formErrors.title && styles.inputError,
                ]}
                placeholder="Ej. Entregar trabajo"
                placeholderTextColor={colors.textSecondary}
                value={newTitle}
                onChangeText={(value) => {
                  setNewTitle(value);

                  if (formErrors.title) {
                    setFormErrors((current) => ({
                      ...current,
                      title: undefined,
                    }));
                  }
                }}
                maxLength={100}
              />
              {formErrors.title ? (
                <Text style={styles.inputErrorText}>
                  {formErrors.title}
                </Text>
              ) : null}

              <Text style={styles.inputLabel}>Asignatura</Text>
              <TextInput
                style={[
                  styles.input,
                  formErrors.subject && styles.inputError,
                ]}
                placeholder="Ej. Biología"
                placeholderTextColor={colors.textSecondary}
                value={newSubject}
                onChangeText={(value) => {
                  setNewSubject(value);

                  if (formErrors.subject) {
                    setFormErrors((current) => ({
                      ...current,
                      subject: undefined,
                    }));
                  }
                }}
                maxLength={100}
              />
              {formErrors.subject ? (
                <Text style={styles.inputErrorText}>
                  {formErrors.subject}
                </Text>
              ) : null}

              <Text style={styles.inputLabel}>Fecha</Text>

              <Pressable
                style={[
                  styles.dateTimeButton,
                  formErrors.date && styles.inputError,
                ]}
                onPress={() => {
                  setShowTimePicker(false);
                  setShowDatePicker(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="Seleccionar fecha"
              >
                <Text
                  style={[
                    styles.dateTimeButtonText,
                    !newDate && styles.dateTimeButtonPlaceholder,
                  ]}
                >
                  {newDate || 'Seleccionar fecha'}
                </Text>

                <Feather
                  name="calendar"
                  size={19}
                  color={colors.primary}
                />
              </Pressable>

              {formErrors.date ? (
                <Text style={styles.inputErrorText}>
                  {formErrors.date}
                </Text>
              ) : (
                <Text style={styles.helperText}>
                  Selecciona el día de tu actividad.
                </Text>
              )}

              {showDatePicker && (
                <View style={styles.pickerContainer}>
                  <DateTimePicker
                    value={obtenerFechaPicker(newDate)}
                    mode="date"
                    display={
                      Platform.OS === 'ios' ? 'spinner' : 'calendar'
                    }
                    onValueChange={handleDateChange}
                    onDismiss={() => setShowDatePicker(false)}
                  />

                  {Platform.OS === 'ios' && (
                    <Pressable
                      style={styles.pickerDoneButton}
                      onPress={() => setShowDatePicker(false)}
                    >
                      <Text style={styles.pickerDoneText}>
                        Listo
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}

              <Text style={styles.inputLabel}>Hora</Text>

              <Pressable
                style={[
                  styles.dateTimeButton,
                  formErrors.time && styles.inputError,
                ]}
                onPress={() => {
                  setShowDatePicker(false);
                  setShowTimePicker(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="Seleccionar hora"
              >
                <Text
                  style={[
                    styles.dateTimeButtonText,
                    !newTime && styles.dateTimeButtonPlaceholder,
                  ]}
                >
                  {newTime || 'Seleccionar hora'}
                </Text>

                <Feather
                  name="clock"
                  size={19}
                  color={colors.primary}
                />
              </Pressable>

              {formErrors.time ? (
                <Text style={styles.inputErrorText}>
                  {formErrors.time}
                </Text>
              ) : (
                <Text style={styles.helperText}>
                  Selecciona la hora de tu actividad.
                </Text>
              )}

              {showTimePicker && (
                <View style={styles.pickerContainer}>
                  <DateTimePicker
                    value={obtenerFechaHora(newTime)}
                    mode="time"
                    display={
                      Platform.OS === 'ios' ? 'spinner' : 'clock'
                    }
                    is24Hour
                    onValueChange={handleTimeChange}
                    onDismiss={() => setShowTimePicker(false)}
                  />

                  {Platform.OS === 'ios' && (
                    <Pressable
                      style={styles.pickerDoneButton}
                      onPress={() => setShowTimePicker(false)}
                    >
                      <Text style={styles.pickerDoneText}>
                        Listo
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}

              <Text style={styles.inputLabel}>Estado</Text>
              <View style={styles.statusOptions}>
                {(
                  ['Próxima', 'Pendiente', 'Completada'] as EstadoEvento[]
                ).map((status) => (
                  <Pressable
                    key={status}
                    style={[
                      styles.statusOption,
                      newStatus === status &&
                        styles.statusOptionSelected,
                    ]}
                    onPress={() => setNewStatus(status)}
                  >
                    <Text
                      style={[
                        styles.statusOptionText,
                        newStatus === status &&
                          styles.statusOptionTextSelected,
                      ]}
                    >
                      {status}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.saveButton,
                  pressed && styles.pressed,
                  saving && styles.disabledButton,
                ]}
                onPress={addEvent}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingEvent ? 'Guardar cambios' : 'Guardar actividad'}
                  </Text>
                )}
              </Pressable>

              <Pressable
                style={styles.cancelButton}
                onPress={() => {
                  closePickers();
                  setModalVisible(false);
                  setEditingEvent(null);
                  setFormErrors({});
                }}
                disabled={saving}
              >
                <Text style={styles.cancelButtonText}>
                  Cancelar
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 16,
  },
  pageHeader: {
    gap: 6,
  },
  title: {
    fontFamily: 'FredokaBold',
    fontSize: 24,
    color: colors.text,
  },
  subtitle: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  monthNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  monthInfo: {
    flex: 1,
    alignItems: 'center',
  },
  monthArrow: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthArrowText: {
    fontFamily: 'FredokaMedium',
    fontSize: 30,
    lineHeight: 34,
    color: colors.primary,
  },
  monthTitle: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 20,
    color: colors.text,
    textAlign: 'center',
  },
  monthSubtitle: {
    fontFamily: 'Fredoka',
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
  },
  calendarCard: {
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 14,
  },
  weekdays: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekday: {
    width: '14.2857%',
    textAlign: 'center',
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: colors.textSecondary,
    paddingVertical: 8,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    marginBottom: 4,
  },
  selectedDay: {
    backgroundColor: colors.primary,
  },
  dayText: {
    fontFamily: 'FredokaMedium',
    fontSize: 15,
    color: colors.text,
  },
  selectedDayText: {
    color: '#FFFFFF',
  },
  eventDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.secondary,
    marginTop: 2,
  },
  selectedEventDot: {
    backgroundColor: '#FFFFFF',
  },
  legend: {
    flexDirection: 'row',
    gap: 18,
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.secondary,
  },
  selectedLegendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  legendText: {
    fontFamily: 'Fredoka',
    fontSize: 12,
    color: colors.textSecondary,
  },
  eventsHeader: {
    marginTop: 8,
  },
  sectionTitle: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 19,
    color: colors.text,
  },
  sectionSubtitle: {
    fontFamily: 'Fredoka',
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
  },
  emptyCard: {
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 16,
    color: colors.text,
    textAlign: 'center',
  },
  emptyText: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryButton: {
    minHeight: 44,
    paddingHorizontal: 22,
    borderRadius: 10,
    backgroundColor: colors.upcomingBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: colors.primary,
  },
  eventCard: {
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 16,
    gap: 14,
  },
  eventTop: {
    flexDirection: 'row',
    gap: 14,
  },
  eventTimeContainer: {
    minWidth: 58,
    paddingTop: 2,
  },
  eventTime: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 15,
    color: colors.primary,
  },
  eventInfo: {
    flex: 1,
    gap: 5,
  },
  eventTitle: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 16,
    color: colors.text,
  },
  eventSubject: {
    fontFamily: 'Fredoka',
    fontSize: 13,
    color: colors.textSecondary,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    borderRadius: 100,
    paddingHorizontal: 11,
    paddingVertical: 5,
    marginTop: 3,
  },
  statusText: {
    fontFamily: 'FredokaMedium',
    fontSize: 12,
  },
  eventActions: {
    gap: 10,
  },
  completeButton: {
    minHeight: 46,
    borderRadius: 10,
    backgroundColor: colors.upcomingBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: colors.primary,
  },
  iconActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  editButton: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: colors.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.overdueBackground,
    backgroundColor: colors.overdueBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  addButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 16,
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
  },
  disabledButton: {
    opacity: 0.6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(32, 38, 56, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    maxHeight: '90%',
    backgroundColor: colors.backgroundElement,
    borderRadius: 18,
    padding: 24,
  },
  modalTitle: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 22,
    color: colors.text,
  },
  modalSubtitle: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 16,
  },
  inputLabel: {
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: colors.text,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontFamily: 'Fredoka',
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.background,
  },
  dateTimeButton: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateTimeButtonText: {
    fontFamily: 'Fredoka',
    fontSize: 15,
    color: colors.text,
  },
  dateTimeButtonPlaceholder: {
    color: colors.textSecondary,
  },
  pickerContainer: {
    marginTop: 8,
    borderRadius: 12,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  pickerDoneButton: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundSelected,
    borderRadius: 10,
    margin: 8,
  },
  pickerDoneText: {
    fontFamily: 'FredokaMedium',
    fontSize: 15,
    color: colors.primary,
  },
  inputError: {
    borderColor: colors.overdueText,
  },
  inputErrorText: {
    fontFamily: 'Fredoka',
    fontSize: 12,
    color: colors.overdueText,
    marginTop: 5,
  },
  helperText: {
    fontFamily: 'Fredoka',
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 5,
  },
  statusOptions: {
    gap: 8,
  },
  statusOption: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundElement,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  statusOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.upcomingBackground,
  },
  statusOptionText: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
  },
  statusOptionTextSelected: {
    fontFamily: 'FredokaMedium',
    color: colors.primary,
  },
  saveButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  saveButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 16,
    color: '#FFFFFF',
  },
  cancelButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  cancelButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 15,
    color: colors.textSecondary,
  },
  errorText: {
    color: '#D32F2F',
  },
});
