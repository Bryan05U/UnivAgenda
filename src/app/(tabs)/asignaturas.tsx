import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
  actualizarAsignatura,
  Asignatura,
  crearAsignatura,
  eliminarAsignatura,
  obtenerAsignaturas,
} from '@/services/asignaturas';

const colors = Colors.light;

type Subject = {
  id: string;
  name: string;
  code: string;
  teacher: string;
  day: string;
  time: string;
  room: string;
};

type FormErrors = {
  name?: string;
  code?: string;
  teacher?: string;
  day?: string;
  time?: string;
  room?: string;
};

function normalizeSubject(subject: Asignatura): Subject {
  return {
    id: subject._id,
    name: subject.name,
    code: subject.code,
    teacher: subject.teacher,
    day: subject.day,
    time: subject.time,
    room: subject.room,
  };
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

export default function AsignaturasScreen() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newTeacher, setNewTeacher] = useState('');
  const [newDay, setNewDay] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newRoom, setNewRoom] = useState('');

  const [showTimePicker, setShowTimePicker] = useState(false);

  const [formErrors, setFormErrors] = useState<FormErrors>({});

  const loadSubjects = useCallback(async () => {
    try {
      setError('');
      setLoading(true);

      const data = await obtenerAsignaturas();

      setSubjects(data.map(normalizeSubject));
    } catch {
      setSubjects([]);
      setError(
        'No pudimos cargar tus asignaturas. Comprueba tu conexión e inténtalo nuevamente.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSubjects();
    }, [loadSubjects])
  );

  const filteredSubjects = subjects.filter((subject) => {
    const term = search.toLowerCase();

    return (
      subject.name.toLowerCase().includes(term) ||
      subject.code.toLowerCase().includes(term) ||
      subject.teacher.toLowerCase().includes(term)
    );
  });

  function resetForm() {
    setNewName('');
    setNewCode('');
    setNewTeacher('');
    setNewDay('');
    setNewTime('');
    setNewRoom('');
    setEditingId(null);
    setFormErrors({});
    setShowTimePicker(false);
  }

  function openNewSubject() {
    resetForm();
    setModalVisible(true);
  }

  function openEditSubject(subject: Subject) {
    setEditingId(subject.id);
    setNewName(subject.name);
    setNewCode(subject.code);
    setNewTeacher(subject.teacher);
    setNewDay(subject.day);
    setNewTime(subject.time);
    setNewRoom(subject.room);
    setFormErrors({});
    setShowTimePicker(false);
    setModalVisible(true);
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

  async function saveSubject() {
    const errors: FormErrors = {};

    if (!newName.trim()) {
      errors.name = 'Ingresa el nombre de la asignatura.';
    }

    if (!newCode.trim()) {
      errors.code = 'Ingresa el código de la asignatura.';
    }

    if (!newTeacher.trim()) {
      errors.teacher = 'Ingresa el nombre del docente.';
    }

    if (!newDay.trim()) {
      errors.day = 'Ingresa el día de la semana.';
    }

    if (!newTime.trim()) {
      errors.time = 'Ingresa la hora de inicio.';
    } else if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(newTime.trim())) {
      errors.time = 'Utiliza el formato HH:mm. Ejemplo: 08:30.';
    }

    if (!newRoom.trim()) {
      errors.room = 'Ingresa la sala de clases.';
    }

    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const datos = {
      name: newName.trim(),
      code: newCode.trim().toUpperCase(),
      teacher: newTeacher.trim(),
      day: newDay.trim(),
      time: newTime.trim(),
      room: newRoom.trim(),
    };

    try {
      setSaving(true);
      setShowTimePicker(false);

      if (editingId) {
        const actualizada = await actualizarAsignatura(
          editingId,
          datos
        );

        setSubjects((current) =>
          current.map((subject) =>
            subject.id === editingId
              ? normalizeSubject(actualizada)
              : subject
          )
        );

        Alert.alert(
          'Asignatura actualizada',
          'Los cambios se guardaron correctamente.'
        );
      } else {
        const creada = await crearAsignatura(datos);

        setSubjects((current) =>
          [...current, normalizeSubject(creada)].sort((a, b) =>
            a.name.localeCompare(b.name)
          )
        );

        Alert.alert(
          'Asignatura registrada',
          'La asignatura se guardó correctamente en la base de datos.'
        );
      }

      resetForm();
      setModalVisible(false);
    } catch {
      Alert.alert(
        'No se pudo guardar',
        'No se pudieron guardar los cambios. Comprueba tu conexión e inténtalo nuevamente.',
      );
    } finally {
      setSaving(false);
    }
  }

  function closeModal() {
    if (saving) return;

    resetForm();
    setModalVisible(false);
  }

  async function confirmDelete(subject: Subject) {
    Alert.alert(
      'Eliminar asignatura',
      `¿Estás seguro de que deseas eliminar "${subject.name}"?`,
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
              setDeletingId(subject.id);

              await eliminarAsignatura(subject.id);

              setSubjects((current) =>
                current.filter((item) => item.id !== subject.id)
              );

              Alert.alert(
                'Asignatura eliminada',
                'El registro se eliminó correctamente.'
              );
            } catch {
              Alert.alert(
                'No se pudo eliminar',
                'No se pudo eliminar la asignatura. Comprueba tu conexión e inténtalo nuevamente.',
              );
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
  }

  function renderSubject(item: Subject) {
    const deleting = deletingId === item.id;

    return (
      <View key={item.id} style={styles.subjectCard}>
        <View style={styles.subjectHeader}>
          <View style={styles.subjectIcon}>
            <Text style={styles.subjectIconText}>◈</Text>
          </View>

          <View style={styles.subjectTitleContainer}>
            <Text style={styles.subjectName}>{item.name}</Text>
            <Text style={styles.subjectCode}>{item.code}</Text>
          </View>
        </View>

        <View style={styles.subjectDetails}>
          <Text style={styles.detailText}>
            Docente: {item.teacher}
          </Text>

          <View style={styles.scheduleContainer}>
            <View style={styles.scheduleItem}>
              <Text style={styles.scheduleLabel}>DÍA</Text>
              <Text style={styles.scheduleValue}>{item.day}</Text>
            </View>

            <View style={styles.scheduleItem}>
              <Text style={styles.scheduleLabel}>HORA</Text>
              <Text style={styles.scheduleValue}>{item.time}</Text>
            </View>
          </View>

          <Text style={styles.detailText}>
            Sala: {item.room}
          </Text>
        </View>

        <View style={styles.actionsContainer}>
          <Pressable
            style={({ pressed }) => [
              styles.editButton,
              pressed && styles.pressed,
            ]}
            onPress={() => openEditSubject(item)}
            disabled={deletingId !== null || saving}
            accessibilityRole="button"
            accessibilityLabel={`Editar ${item.name}`}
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
            onPress={() => confirmDelete(item)}
            disabled={deletingId !== null || saving}
            accessibilityRole="button"
            accessibilityLabel={`Eliminar ${item.name}`}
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
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>Asignaturas</Text>
          <Text style={styles.subtitle}>
            Organiza tus cursos y horarios.
          </Text>
        </View>

        <TextInput
          style={styles.searchInput}
          placeholder="Buscar asignatura..."
          placeholderTextColor={colors.textSecondary}
          value={search}
          onChangeText={setSearch}
        />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Mis asignaturas</Text>
          <Text style={styles.countText}>
            {loading || !!error
              ? '— asignaturas'
              : `${subjects.length} ${
                  subjects.length === 1 ? 'asignatura' : 'asignaturas'
                }`}
          </Text>
        </View>

        {loading ? (
          <View style={styles.statusContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.statusText}>
              Cargando asignaturas...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.statusContainer}>
            <Text style={styles.errorText}>{error}</Text>

            <Pressable
              style={({ pressed }) => [
                styles.retryButton,
                pressed && styles.pressed,
              ]}
              onPress={loadSubjects}
            >
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </Pressable>
          </View>
        ) : filteredSubjects.length > 0 ? (
          <View style={styles.listContent}>
            {filteredSubjects.map(renderSubject)}
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {search
                ? 'No se encontraron asignaturas.'
                : 'Todavía no tienes asignaturas.'}
            </Text>
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.addButton,
            (loading || !!error) && styles.disabledButton,
            pressed && !loading && !error && styles.pressed,
          ]}
          onPress={openNewSubject}
          disabled={loading || !!error}
          accessibilityRole="button"
        >
          <Text style={styles.addButtonText}>
            + Agregar asignatura
          </Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalContent}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.modalTitle}>
                {editingId ? 'Editar asignatura' : 'Nueva asignatura'}
              </Text>

              <Text style={styles.modalSubtitle}>
                {editingId
                  ? 'Modifica la información del curso.'
                  : 'Completa la información del curso.'}
              </Text>

              <Text style={styles.inputLabel}>Nombre</Text>
              <TextInput
                style={[
                  styles.input,
                  formErrors.name && styles.inputError,
                ]}
                placeholder="Ej. Física"
                placeholderTextColor={colors.textSecondary}
                value={newName}
                onChangeText={(value) => {
                  setNewName(value);
                  setFormErrors((current) => ({
                    ...current,
                    name: undefined,
                  }));
                }}
                editable={!saving}
              />
              {formErrors.name && (
                <Text style={styles.fieldError}>{formErrors.name}</Text>
              )}

              <Text style={styles.inputLabel}>Código</Text>
              <TextInput
                style={[
                  styles.input,
                  formErrors.code && styles.inputError,
                ]}
                placeholder="Ej. FIS104"
                placeholderTextColor={colors.textSecondary}
                value={newCode}
                onChangeText={(value) => {
                  setNewCode(value);
                  setFormErrors((current) => ({
                    ...current,
                    code: undefined,
                  }));
                }}
                autoCapitalize="characters"
                editable={!saving}
              />
              {formErrors.code && (
                <Text style={styles.fieldError}>{formErrors.code}</Text>
              )}

              <Text style={styles.inputLabel}>Docente</Text>
              <TextInput
                style={[
                  styles.input,
                  formErrors.teacher && styles.inputError,
                ]}
                placeholder="Nombre del docente"
                placeholderTextColor={colors.textSecondary}
                value={newTeacher}
                onChangeText={(value) => {
                  setNewTeacher(value);
                  setFormErrors((current) => ({
                    ...current,
                    teacher: undefined,
                  }));
                }}
                editable={!saving}
              />
              {formErrors.teacher && (
                <Text style={styles.fieldError}>{formErrors.teacher}</Text>
              )}

              <Text style={styles.inputLabel}>Día de la semana</Text>
              <TextInput
                style={[
                  styles.input,
                  formErrors.day && styles.inputError,
                ]}
                placeholder="Ej. Jueves"
                placeholderTextColor={colors.textSecondary}
                value={newDay}
                onChangeText={(value) => {
                  setNewDay(value);
                  setFormErrors((current) => ({
                    ...current,
                    day: undefined,
                  }));
                }}
                editable={!saving}
              />
              {formErrors.day && (
                <Text style={styles.fieldError}>{formErrors.day}</Text>
              )}

              <Text style={styles.inputLabel}>Hora de inicio</Text>

              <Pressable
                style={[
                  styles.dateTimeButton,
                  formErrors.time && styles.inputError,
                ]}
                onPress={() => {
                  setShowTimePicker((current) => !current);
                }}
                disabled={saving}
                accessibilityRole="button"
                accessibilityLabel="Seleccionar hora de inicio"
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
                <Text style={styles.fieldError}>{formErrors.time}</Text>
              ) : (
                <Text style={styles.helperText}>
                  Selecciona la hora de inicio de tu asignatura.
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

              <Text style={styles.inputLabel}>Sala</Text>
              <TextInput
                style={[
                  styles.input,
                  formErrors.room && styles.inputError,
                ]}
                placeholder="Ej. Sala 202"
                placeholderTextColor={colors.textSecondary}
                value={newRoom}
                onChangeText={(value) => {
                  setNewRoom(value);
                  setFormErrors((current) => ({
                    ...current,
                    room: undefined,
                  }));
                }}
                editable={!saving}
              />
              {formErrors.room && (
                <Text style={styles.fieldError}>{formErrors.room}</Text>
              )}

              <Pressable
                style={({ pressed }) => [
                  styles.saveButton,
                  saving && styles.disabledButton,
                  pressed && !saving && styles.pressed,
                ]}
                onPress={saveSubject}
                disabled={saving}
                accessibilityRole="button"
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingId
                      ? 'Guardar cambios'
                      : 'Guardar asignatura'}
                  </Text>
                )}
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.cancelButton,
                  pressed && !saving && styles.pressed,
                ]}
                onPress={closeModal}
                disabled={saving}
                accessibilityRole="button"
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
    gap: 24,
  },
  header: {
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
  searchInput: {
    height: 50,
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontFamily: 'Fredoka',
    fontSize: 15,
    color: colors.text,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 19,
    color: colors.text,
  },
  countText: {
    fontFamily: 'Fredoka',
    fontSize: 13,
    color: colors.textSecondary,
  },
  listContent: {
    gap: 14,
  },
  subjectCard: {
    backgroundColor: colors.backgroundElement,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  subjectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subjectIcon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  subjectIconText: {
    fontSize: 25,
    color: colors.primary,
  },
  subjectTitleContainer: {
    flex: 1,
  },
  subjectName: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 18,
    color: colors.text,
  },
  subjectCode: {
    fontFamily: 'Fredoka',
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  subjectDetails: {
    marginTop: 14,
    gap: 10,
  },
  detailText: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
  },
  scheduleContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  scheduleItem: {
    flex: 1,
    backgroundColor: colors.backgroundSelected,
    borderRadius: 10,
    padding: 10,
  },
  scheduleLabel: {
    fontFamily: 'FredokaMedium',
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 3,
  },
  scheduleValue: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 15,
    color: colors.primary,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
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
  disabledButton: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.7,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontFamily: 'Fredoka',
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  statusContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  statusText: {
    fontFamily: 'Fredoka',
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: 12,
  },
  errorText: {
    fontFamily: 'Fredoka',
    fontSize: 15,
    color: colors.overdueText,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    minHeight: 46,
    paddingHorizontal: 24,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  addButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 16,
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(32,38,56,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: colors.backgroundElement,
    borderRadius: 18,
    padding: 24,
    maxHeight: '90%',
  },
  modalTitle: {
    fontFamily: 'FredokaBold',
    fontSize: 23,
    color: colors.text,
  },
  modalSubtitle: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 18,
  },
  inputLabel: {
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: colors.text,
    marginBottom: 6,
  },
  input: {
    minHeight: 48,
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    fontFamily: 'Fredoka',
    fontSize: 15,
    color: colors.text,
    marginBottom: 14,
  },
  dateTimeButton: {
    minHeight: 48,
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 13,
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
    marginBottom: 14,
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
  helperText: {
    fontFamily: 'Fredoka',
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 5,
    marginBottom: 14,
  },
  inputError: {
    borderColor: colors.overdueText,
  },
  fieldError: {
    fontFamily: 'Fredoka',
    fontSize: 12,
    color: colors.overdueText,
    marginTop: -9,
    marginBottom: 12,
  },
  saveButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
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
