import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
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
  cancelarRecordatorios,
  programarRecordatoriosTarea,
} from '@/services/notificaciones';
import {
  actualizarTarea,
  crearTarea,
  eliminarTarea,
  obtenerTareas,
  subirImagenTarea,
  type Prioridad,
  type Tarea,
} from '@/services/tareas';
import { loadData, StorageKeys } from '@/storage/appStorage';

const colors = Colors.light;

type Task = {
  id: string;
  title: string;
  subject: string;
  details: string;
  dueDate: string;
  dueTime: string;
  priority: Prioridad;
  completed: boolean;
  imageUrl?: string | null;
};

type Filter = 'Todas' | 'Pendientes' | 'Completadas';
type TaskField = 'title' | 'subject' | 'date' | 'time';
type TaskErrors = Partial<Record<TaskField, string>>;

const initialTasks: Task[] = [
  {
    id: '1',
    title: 'Informe de Biología',
    subject: 'Biología',
    details: 'Preparar informe de laboratorio.',
    dueDate: '24/11/2026',
    dueTime: '10:00',
    priority: 'media',
    completed: false,
  },
  {
    id: '2',
    title: 'Ejercicios de Álgebra',
    subject: 'Matemáticas',
    details: 'Resolver ejercicios del capítulo 4.',
    dueDate: '26/11/2026',
    dueTime: '08:30',
    priority: 'media',
    completed: false,
  },
  {
    id: '3',
    title: 'Lectura capítulo 3',
    subject: 'Historia',
    details: 'Repasar contenidos para la clase.',
    dueDate: '27/11/2026',
    dueTime: '14:00',
    priority: 'media',
    completed: true,
  },
];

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

function adaptarTarea(tarea: Tarea): Task {
  return {
    id: tarea._id,
    title: tarea.title,
    subject: tarea.subject,
    details: tarea.details || '',
    dueDate: convertirFechaPantalla(tarea.dueDate),
    dueTime: tarea.dueTime,
    priority: tarea.priority ?? 'media',
    completed: tarea.completed,
    imageUrl: tarea.imageUrl || null,
  };
}

function prepararTareaAPI(task: Task) {
  return {
    title: task.title,
    subject: task.subject,
    details: task.details,
    dueDate: convertirFechaAPI(task.dueDate),
    dueTime: task.dueTime,
    priority: task.priority ?? 'media',
    completed: task.completed,
    imageUrl: task.imageUrl || null,
  };
}

// Sincronizar los recordatorios de una tarea con sus datos actuales.
async function sincronizarRecordatoriosTarea(
  tarea: Tarea
): Promise<void> {
  try {
    await programarRecordatoriosTarea({
      _id: tarea._id,
      title: tarea.title,
      subject: tarea.subject,
      dueDate: tarea.dueDate,
      dueTime: tarea.dueTime,
      completed: tarea.completed,
    });
  } catch (error) {
    console.warn(
      'No se pudieron sincronizar los recordatorios de la tarea:',
      error
    );
  }
}

function obtenerFechaHora(hora: string): Date {
  const fecha = new Date();
  const coincidencia = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora);

  if (coincidencia) {
    fecha.setHours(
      Number(coincidencia[1]),
      Number(coincidencia[2]),
      0,
      0,
    );
  } else {
    fecha.setSeconds(0, 0);
  }

  return fecha;
}

function obtenerFechaPicker(fecha: string): Date {
  const coincidencia = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(fecha);

  if (coincidencia) {
    const dia = Number(coincidencia[1]);
    const mes = Number(coincidencia[2]);
    const anio = Number(coincidencia[3]);

    const seleccionada = new Date(anio, mes - 1, dia);

    if (
      seleccionada.getDate() === dia &&
      seleccionada.getMonth() === mes - 1 &&
      seleccionada.getFullYear() === anio
    ) {
      return seleccionada;
    }
  }

  return new Date();
}

function formatearFechaPicker(fecha: Date): string {
  const dia = String(fecha.getDate()).padStart(2, '0');
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const anio = fecha.getFullYear();

  return `${dia}/${mes}/${anio}`;
}

export default function TasksScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('Todas');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newDetails, setNewDetails] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newPriority, setNewPriority] = useState<Prioridad>('media');
  const [newImageUri, setNewImageUri] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<TaskErrors>({});
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  function closePickers() {
    setShowDatePicker(false);
    setShowTimePicker(false);
  }

  function clearTaskError(field: TaskField) {
    setFieldErrors((current) => {
      if (!current[field]) return current;

      const updated = { ...current };
      delete updated[field];
      return updated;
    });
  }

  async function selectImage() {
    try {
      if (Platform.OS === 'ios') {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          Alert.alert(
            'Permiso denegado',
            'Para seleccionar una fotografía, debes permitir el acceso a tus imágenes desde los ajustes del dispositivo.',
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        setNewImageUri(result.assets[0].uri);
      }
    } catch {
      Alert.alert(
        'No se pudo abrir la galería',
        'Ocurrió un problema al abrir el selector de fotografías. Inténtalo nuevamente.',
      );
    }
  }

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError('');

      let tareasAPI = await obtenerTareas();

      if (tareasAPI.length === 0) {
        const tareasLocales = await loadData<Task[]>(
          StorageKeys.tasks,
          initialTasks,
        );

        for (const tareaLocal of tareasLocales) {
          await crearTarea(prepararTareaAPI(tareaLocal));
        }

        tareasAPI = await obtenerTareas();
      }

      setTasks(tareasAPI.map(adaptarTarea));

      // Sincronizar los recordatorios de las tareas existentes.
      for (const tarea of tareasAPI) {
        await sincronizarRecordatoriosTarea(tarea);
      }
    } catch {
      setTasks([]);
      setLoadError(
        'No pudimos cargar tus tareas. Comprueba tu conexión e inténtalo nuevamente.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTasks();
    }, [loadTasks]),
  );

  async function toggleTask(id: string) {
    const tarea = tasks.find((item) => item.id === id);

    if (!tarea || busyTaskId) return;

    try {
      setBusyTaskId(id);

      const actualizada = await actualizarTarea(id, {
        completed: !tarea.completed,
      });

      setTasks((current) =>
        current.map((item) =>
          item.id === id ? adaptarTarea(actualizada) : item,
        ),
      );

      await sincronizarRecordatoriosTarea(actualizada);
    } catch {
      Alert.alert(
        'No se pudo actualizar',
        'No se pudieron guardar los cambios. Comprueba tu conexión e inténtalo nuevamente.',
      );
    } finally {
      setBusyTaskId(null);
    }
  }

  function deleteTask(id: string) {
    if (busyTaskId) return;

    Alert.alert(
      'Eliminar tarea',
      '¿Estás seguro de que deseas eliminar esta tarea?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusyTaskId(id);
              await eliminarTarea(id);
              await cancelarRecordatorios('tarea', id);

              setTasks((current) =>
                current.filter((task) => task.id !== id),
              );
            } catch {
              Alert.alert(
                'No se pudo eliminar',
                'No se pudo eliminar la tarea. Comprueba tu conexión e inténtalo nuevamente.',
              );
            } finally {
              setBusyTaskId(null);
            }
          },
        },
      ],
    );
  }

  function openModal() {
    setEditingTaskId(null);
    setNewTitle('');
    setNewSubject('');
    setNewDetails('');
    setNewDate('');
    setNewTime('');
    setNewPriority('media');
    setNewImageUri(null);
    setFieldErrors({});
    closePickers();
    setModalVisible(true);
  }

  function openEditModal(task: Task) {
    if (busyTaskId || saving) return;

    setEditingTaskId(task.id);
    setNewTitle(task.title);
    setNewSubject(task.subject);
    setNewDetails(task.details);
    setNewDate(task.dueDate);
    setNewTime(task.dueTime);
    setNewPriority(task.priority ?? 'media');
    setNewImageUri(task.imageUrl || null);
    setFieldErrors({});
    closePickers();
    setModalVisible(true);
  }

  async function saveTask() {
    if (saving) return;

    const errors: TaskErrors = {};

    if (!newTitle.trim()) {
      errors.title = 'El título es obligatorio.';
    } else if (newTitle.trim().length < 3) {
      errors.title = 'El título debe tener al menos 3 caracteres.';
    }

    if (!newSubject.trim()) {
      errors.subject = 'La asignatura es obligatoria.';
    }

    if (!newDate.trim()) {
      errors.date = 'La fecha de entrega es obligatoria.';
    } else {
      try {
        convertirFechaAPI(newDate.trim());
      } catch {
        errors.date = 'Ingresa una fecha válida en formato DD/MM/AAAA.';
      }
    }

    if (!newTime.trim()) {
      errors.time = 'La hora es obligatoria.';
    } else if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(newTime.trim())) {
      errors.time = 'Ingresa una hora válida entre 00:00 y 23:59.';
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) return;

    try {
      setSaving(true);

      let imageUrl: string | null = null;

      if (newImageUri) {
        imageUrl =
          newImageUri.startsWith('https://') ||
          newImageUri.startsWith('http://')
            ? newImageUri
            : await subirImagenTarea(newImageUri);
      }

      const datos = {
        title: newTitle.trim(),
        subject: newSubject.trim(),
        details: newDetails.trim(),
        dueDate: convertirFechaAPI(newDate.trim()),
        dueTime: newTime.trim(),
        priority: newPriority,
        completed: false,
        imageUrl,
      };

      if (editingTaskId) {
        const tareaActual = tasks.find(
          (task) => task.id === editingTaskId,
        );

        if (!tareaActual) {
          throw new Error('No se encontró la tarea que deseas editar.');
        }

        const tareaActualizada = await actualizarTarea(editingTaskId, {
          ...datos,
          completed: tareaActual.completed,
        });

        setTasks((current) =>
          current.map((task) =>
            task.id === editingTaskId
              ? adaptarTarea(tareaActualizada)
              : task,
          ),
        );

        await sincronizarRecordatoriosTarea(tareaActualizada);

        Alert.alert(
          '¡Tarea actualizada!',
          'Los cambios se guardaron correctamente en MongoDB.',
        );
      } else {
        const tareaCreada = await crearTarea(datos);

        setTasks((current) => [
          ...current,
          adaptarTarea(tareaCreada),
        ]);

        await sincronizarRecordatoriosTarea(tareaCreada);

        Alert.alert(
          '¡Tarea agregada!',
          'La tarea se guardó correctamente en MongoDB.',
        );
      }

      setFilter('Todas');
      setSearch('');
      setModalVisible(false);
      setEditingTaskId(null);
      setFieldErrors({});
      closePickers();
    } catch {
      Alert.alert(
        'No se pudo guardar',
        'No se pudieron guardar los cambios. Comprueba tu conexión e inténtalo nuevamente. Si agregaste una fotografía, verifica también tu conexión e inténtalo de nuevo.',
      );
    } finally {
      setSaving(false);
    }
  }

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      task.subject.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === 'Todas' ||
      (filter === 'Pendientes' && !task.completed) ||
      (filter === 'Completadas' && task.completed);

    return matchesSearch && matchesFilter;
  });

  const pendingCount = tasks.filter((task) => !task.completed).length;
  const completedCount = tasks.filter((task) => task.completed).length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={loading || loadError ? [] : filteredTasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <View style={styles.pageHeader}>
              <Text style={styles.title}>Mis tareas</Text>
              <Text style={styles.subtitle}>
                Organiza y lleva el seguimiento de tus actividades.
              </Text>
            </View>

            <View style={styles.summary}>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryNumber}>
                  {loading || !!loadError ? '—' : pendingCount}
                </Text>
                <Text style={styles.summaryLabel}>Pendientes</Text>
              </View>

              <View style={styles.summaryCard}>
                <Text style={styles.summaryNumber}>
                  {loading || !!loadError ? '—' : completedCount}
                </Text>
                <Text style={styles.summaryLabel}>Completadas</Text>
              </View>
            </View>

            <TextInput
              style={styles.search}
              placeholder="Buscar tarea..."
              placeholderTextColor={colors.textSecondary}
              value={search}
              onChangeText={setSearch}
              accessibilityLabel="Buscar tareas"
            />

            <View style={styles.filters}>
              {(['Todas', 'Pendientes', 'Completadas'] as Filter[]).map(
                (item) => (
                  <Pressable
                    key={item}
                    style={[
                      styles.filterButton,
                      filter === item && styles.filterSelected,
                    ]}
                    onPress={() => setFilter(item)}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        filter === item && styles.filterTextSelected,
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                ),
              )}
            </View>

            <Text style={styles.sectionTitle}>Lista de tareas</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.taskCard}>
            <Pressable
              style={({ pressed }) => [
                styles.taskMain,
                pressed && styles.pressed,
              ]}
              onPress={() => toggleTask(item.id)}
              disabled={busyTaskId !== null}
              accessibilityRole="button"
              accessibilityLabel={`${item.title}. ${item.completed ? 'Completada' : 'Pendiente'}. Pulsa para cambiar el estado.`}
            >
              <View style={styles.taskRow}>
                <View
                  style={[
                    styles.checkCircle,
                    item.completed && styles.checkCompleted,
                  ]}
                >
                  {item.completed && (
                    <Text style={styles.checkText}>✓</Text>
                  )}
                </View>

                <View style={styles.taskContent}>
                  <Text
                    style={[
                      styles.taskTitle,
                      item.completed && styles.completedTitle,
                    ]}
                  >
                    {item.title}
                  </Text>

                  <Text style={styles.taskSubject}>{item.subject}</Text>

                  <View
                    style={[
                      styles.priorityBadge,
                      item.priority === 'alta'
                        ? styles.highPriorityBadge
                        : item.priority === 'baja'
                          ? styles.lowPriorityBadge
                          : styles.mediumPriorityBadge,
                    ]}
                  >
                    <Text
                      style={[
                        styles.priorityBadgeText,
                        item.priority === 'alta'
                          ? styles.highPriorityText
                          : item.priority === 'baja'
                            ? styles.lowPriorityText
                            : styles.mediumPriorityText,
                      ]}
                    >
                      Prioridad {item.priority ?? 'media'}
                    </Text>
                  </View>

                  {item.details ? (
                    <Text style={styles.taskDetails}>
                      {item.details}
                    </Text>
                  ) : null}

                  {item.imageUrl ? (
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={styles.taskImage}
                      contentFit="cover"
                    />
                  ) : null}

                  <Text style={styles.taskDate}>
                    {item.dueDate} · {item.dueTime}
                  </Text>

                  <View
                    style={[
                      styles.statusBadge,
                      item.completed
                        ? styles.completedBadge
                        : styles.pendingBadge,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        item.completed
                          ? styles.completedStatusText
                          : styles.pendingStatusText,
                      ]}
                    >
                      {item.completed ? 'Completada' : 'Pendiente'}
                    </Text>
                  </View>
                </View>
              </View>
            </Pressable>

            <View style={styles.taskActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.editButton,
                  pressed && styles.pressed,
                ]}
                onPress={() => openEditModal(item)}
                disabled={busyTaskId !== null || saving}
                accessibilityRole="button"
                accessibilityLabel={`Editar ${item.title}`}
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
                onPress={() => deleteTask(item.id)}
                disabled={busyTaskId !== null || saving}
                accessibilityRole="button"
                accessibilityLabel={`Eliminar ${item.title}`}
                hitSlop={6}
              >
                {busyTaskId === item.id ? (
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
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            {loading ? (
              <>
                <ActivityIndicator
                  size="large"
                  color={colors.primary}
                />
                <Text style={styles.emptyText}>Cargando tareas...</Text>
              </>
            ) : loadError ? (
              <>
                <Text style={styles.emptyText}>
                  No se pudieron cargar las tareas.
                </Text>
                <Text style={styles.errorText}>{loadError}</Text>
                <Pressable
                  style={styles.retryButton}
                  onPress={loadTasks}
                >
                  <Text style={styles.retryButtonText}>Reintentar</Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.emptyText}>
                No se encontraron tareas.
              </Text>
            )}
          </View>
        }
        ListFooterComponent={
          <Pressable
            style={({ pressed }) => [
              styles.addButton,
              (loading || !!loadError) && styles.disabledButton,
              pressed && !loading && !loadError && styles.pressed,
            ]}
            onPress={openModal}
            disabled={loading || !!loadError}
          >
            <Text style={styles.addButtonText}>+ Agregar tarea</Text>
          </Pressable>
        }
      />

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!saving) {
            closePickers();
            setModalVisible(false);
          }
        }}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalContent}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.modalTitle}>
                {editingTaskId ? 'Editar tarea' : 'Nueva tarea'}
              </Text>

              <Text style={styles.modalSubtitle}>
                {editingTaskId
                  ? 'Modifica los datos de tu actividad.'
                  : 'Completa los datos de tu actividad.'}
              </Text>

              <Text style={styles.inputLabel}>Título</Text>
              <TextInput
                style={[
                  styles.input,
                  fieldErrors.title && styles.inputError,
                ]}
                placeholder="Ej. Entregar informe"
                placeholderTextColor={colors.textSecondary}
                value={newTitle}
                onChangeText={(value) => {
                  setNewTitle(value);
                  clearTaskError('title');
                }}
                editable={!saving}
                maxLength={100}
              />
              {fieldErrors.title ? (
                <Text style={styles.inputErrorText}>
                  {fieldErrors.title}
                </Text>
              ) : null}

              <Text style={styles.inputLabel}>Asignatura</Text>
              <TextInput
                style={[
                  styles.input,
                  fieldErrors.subject && styles.inputError,
                ]}
                placeholder="Ej. Biología"
                placeholderTextColor={colors.textSecondary}
                value={newSubject}
                onChangeText={(value) => {
                  setNewSubject(value);
                  clearTaskError('subject');
                }}
                editable={!saving}
                maxLength={80}
              />
              {fieldErrors.subject ? (
                <Text style={styles.inputErrorText}>
                  {fieldErrors.subject}
                </Text>
              ) : null}

              <Text style={styles.inputLabel}>Detalles</Text>
              <TextInput
                style={[styles.input, styles.detailsInput]}
                placeholder="Descripción (opcional)"
                placeholderTextColor={colors.textSecondary}
                value={newDetails}
                onChangeText={setNewDetails}
                multiline
                editable={!saving}
                maxLength={1000}
              />

              <Text style={styles.inputLabel}>
                Fotografía (opcional)
              </Text>
              <Pressable
                style={({ pressed }) => [
                  styles.imagePickerButton,
                  pressed && styles.pressed,
                  saving && styles.disabledButton,
                ]}
                onPress={selectImage}
                disabled={saving}
              >
                <Text style={styles.imagePickerButtonText}>
                  {newImageUri
                    ? 'Cambiar fotografía'
                    : 'Seleccionar fotografía'}
                </Text>
              </Pressable>

              {newImageUri ? (
                <View style={styles.imagePreviewContainer}>
                  <Image
                    source={{ uri: newImageUri }}
                    style={styles.imagePreview}
                    contentFit="cover"
                  />
                  <Pressable
                    style={styles.removeImageButton}
                    onPress={() => setNewImageUri(null)}
                    disabled={saving}
                  >
                    <Text style={styles.removeImageText}>
                      Quitar fotografía
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              <Text style={styles.inputLabel}>Prioridad</Text>
              <View style={styles.priorityOptions}>
                {(['baja', 'media', 'alta'] as Prioridad[]).map(
                  (priority) => (
                    <Pressable
                      key={priority}
                      style={[
                        styles.priorityOption,
                        newPriority === priority &&
                          styles.priorityOptionSelected,
                        saving && styles.disabledButton,
                      ]}
                      onPress={() => setNewPriority(priority)}
                      disabled={saving}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: newPriority === priority,
                      }}
                    >
                      <Text
                        style={[
                          styles.priorityOptionText,
                          newPriority === priority &&
                            styles.priorityOptionTextSelected,
                        ]}
                      >
                        {priority.charAt(0).toUpperCase() +
                          priority.slice(1)}
                      </Text>
                    </Pressable>
                  ),
                )}
              </View>

              <Text style={styles.inputLabel}>Fecha de entrega</Text>

              <Pressable
                style={[
                  styles.input,
                  styles.timePickerButton,
                  fieldErrors.date && styles.inputError,
                ]}
                onPress={() => {
                  if (!saving) {
                    setShowTimePicker(false);
                    setShowDatePicker(true);
                  }
                }}
                disabled={saving}
                accessibilityRole="button"
                accessibilityLabel={`Seleccionar fecha de entrega. Fecha actual: ${newDate || 'Sin seleccionar'}`}
              >
                <Text
                  style={[
                    styles.timePickerText,
                    !newDate && styles.timePickerPlaceholder,
                  ]}
                >
                  {newDate || 'Seleccionar fecha'}
                </Text>

                <Feather
                  name="calendar"
                  size={20}
                  color={colors.primary}
                />
              </Pressable>

              {showDatePicker && (
                <>
                  <DateTimePicker
                    value={obtenerFechaPicker(newDate)}
                    mode="date"
                    display={
                      Platform.OS === 'ios' ? 'spinner' : 'calendar'
                    }
                    onValueChange={(_event, selectedDate) => {
                      if (!selectedDate) return;

                      setNewDate(formatearFechaPicker(selectedDate));
                      clearTaskError('date');

                      if (Platform.OS === 'android') {
                        setShowDatePicker(false);
                      }
                    }}
                    onDismiss={() => setShowDatePicker(false)}
                  />

                  {Platform.OS === 'ios' && (
                    <Pressable
                      style={styles.timePickerDone}
                      onPress={() => setShowDatePicker(false)}
                    >
                      <Text style={styles.timePickerDoneText}>
                        Listo
                      </Text>
                    </Pressable>
                  )}
                </>
              )}

              {fieldErrors.date ? (
                <Text style={styles.inputErrorText}>
                  {fieldErrors.date}
                </Text>
              ) : null}

              <Text style={styles.inputLabel}>Hora</Text>

              <Pressable
                style={[
                  styles.input,
                  styles.timePickerButton,
                  fieldErrors.time && styles.inputError,
                ]}
                onPress={() => {
                  if (!saving) {
                    setShowDatePicker(false);
                    setShowTimePicker(true);
                  }
                }}
                disabled={saving}
                accessibilityRole="button"
                accessibilityLabel={`Seleccionar hora de entrega. Hora actual: ${newTime || 'Sin seleccionar'}`}
              >
                <Text
                  style={[
                    styles.timePickerText,
                    !newTime && styles.timePickerPlaceholder,
                  ]}
                >
                  {newTime || 'Seleccionar hora'}
                </Text>

                <Feather
                  name="clock"
                  size={20}
                  color={colors.primary}
                />
              </Pressable>

              {showTimePicker && (
                <>
                  <DateTimePicker
                    value={obtenerFechaHora(newTime)}
                    mode="time"
                    display={
                      Platform.OS === 'ios' ? 'spinner' : 'clock'
                    }
                    is24Hour
                    onValueChange={(_event, selectedDate) => {
                      if (!selectedDate) return;

                      const hours = String(
                        selectedDate.getHours(),
                      ).padStart(2, '0');

                      const minutes = String(
                        selectedDate.getMinutes(),
                      ).padStart(2, '0');

                      setNewTime(`${hours}:${minutes}`);
                      clearTaskError('time');

                      if (Platform.OS === 'android') {
                        setShowTimePicker(false);
                      }
                    }}
                    onDismiss={() => setShowTimePicker(false)}
                  />

                  {Platform.OS === 'ios' && (
                    <Pressable
                      style={styles.timePickerDone}
                      onPress={() => setShowTimePicker(false)}
                    >
                      <Text style={styles.timePickerDoneText}>
                        Listo
                      </Text>
                    </Pressable>
                  )}
                </>
              )}

              {fieldErrors.time ? (
                <Text style={styles.inputErrorText}>
                  {fieldErrors.time}
                </Text>
              ) : null}

              <Pressable
                style={({ pressed }) => [
                  styles.saveButton,
                  pressed && styles.pressed,
                  saving && styles.disabledButton,
                ]}
                onPress={saveTask}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingTaskId
                      ? 'Guardar cambios'
                      : 'Guardar tarea'}
                  </Text>
                )}
              </Pressable>

              <Pressable
                style={styles.cancelButton}
                onPress={() => {
                  closePickers();
                  setModalVisible(false);
                }}
                disabled={saving}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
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
    gap: 14,
  },
  headerContent: {
    gap: 14,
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
  summary: {
    flexDirection: 'row',
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  summaryNumber: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 24,
    color: colors.primary,
  },
  summaryLabel: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
  },
  search: {
    height: 52,
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontFamily: 'Fredoka',
    fontSize: 16,
    color: colors.text,
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundElement,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  filterSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    fontFamily: 'FredokaMedium',
    fontSize: 13,
    color: colors.textSecondary,
  },
  filterTextSelected: {
    color: '#FFFFFF',
  },
  sectionTitle: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 18,
    color: colors.text,
    marginTop: 4,
  },
  taskCard: {
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    gap: 14,
  },
  taskMain: {
    minHeight: 48,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkCompleted: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  checkText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'FredokaBold',
  },
  taskContent: {
    flex: 1,
    gap: 6,
  },
  taskTitle: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 16,
    color: colors.text,
  },
  completedTitle: {
    textDecorationLine: 'line-through',
  },
  taskSubject: {
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: colors.primary,
  },
  priorityBadge: {
    alignSelf: 'flex-start',
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginTop: 2,
  },
  lowPriorityBadge: {
    backgroundColor: colors.backgroundSelected,
  },
  mediumPriorityBadge: {
    backgroundColor: colors.pendingBackground,
  },
  highPriorityBadge: {
    backgroundColor: colors.overdueBackground,
  },
  priorityBadgeText: {
    fontFamily: 'FredokaMedium',
    fontSize: 12,
  },
  lowPriorityText: {
    color: colors.primary,
  },
  mediumPriorityText: {
    color: colors.text,
  },
  highPriorityText: {
    color: colors.overdueText,
  },
  taskDetails: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  taskImage: {
    width: '100%',
    height: 150,
    borderRadius: 10,
    marginTop: 6,
    backgroundColor: colors.background,
  },
  taskDate: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 4,
  },
  pendingBadge: {
    backgroundColor: colors.pendingBackground,
  },
  completedBadge: {
    backgroundColor: colors.completedBackground,
  },
  statusText: {
    fontFamily: 'FredokaMedium',
    fontSize: 13,
  },
  pendingStatusText: {
    color: colors.text,
  },
  completedStatusText: {
    color: colors.completedText,
  },
  taskActions: {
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
  empty: {
    paddingVertical: 32,
    alignItems: 'center',
    gap: 12,
  },
  emptyText: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  errorText: {
    fontFamily: 'Fredoka',
    fontSize: 13,
    color: colors.overdueText,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 44,
    minWidth: 140,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 14,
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
    marginBottom: 20,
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
  inputError: {
    borderColor: colors.overdueText,
  },
  inputErrorText: {
    fontFamily: 'Fredoka',
    fontSize: 12,
    color: colors.overdueText,
    marginTop: 5,
  },
  timePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timePickerText: {
    fontFamily: 'Fredoka',
    fontSize: 15,
    color: colors.text,
  },
  timePickerPlaceholder: {
    color: colors.textSecondary,
  },
  timePickerDone: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundSelected,
    borderRadius: 10,
    marginTop: 8,
  },
  timePickerDoneText: {
    fontFamily: 'FredokaMedium',
    fontSize: 15,
    color: colors.primary,
  },
  imagePickerButton: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  imagePickerButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: colors.primary,
  },
  imagePreviewContainer: {
    marginTop: 12,
    gap: 8,
  },
  imagePreview: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  removeImageButton: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  removeImageText: {
    fontFamily: 'FredokaMedium',
    fontSize: 13,
    color: colors.overdueText,
  },
  priorityOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityOption: {
    flex: 1,
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  priorityOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  priorityOptionText: {
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: colors.textSecondary,
  },
  priorityOptionTextSelected: {
    color: '#FFFFFF',
  },
  detailsInput: {
    minHeight: 90,
    textAlignVertical: 'top',
    paddingTop: 12,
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
});
