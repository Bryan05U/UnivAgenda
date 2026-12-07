import { useEffect, useState } from 'react';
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

  // Cargar asignaturas desde MongoDB
  async function loadSubjects() {
    try {
      setError('');
      setLoading(true);

      const data = await obtenerAsignaturas();

      setSubjects(data.map(normalizeSubject));
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar las asignaturas.';

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubjects();
  }, []);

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
    setModalVisible(true);
  }

  async function saveSubject() {
    if (
      !newName.trim() ||
      !newCode.trim() ||
      !newTeacher.trim() ||
      !newDay.trim() ||
      !newTime.trim() ||
      !newRoom.trim()
    ) {
      Alert.alert(
        'Campos incompletos',
        'Completa todos los campos para guardar la asignatura.'
      );
      return;
    }

    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!timePattern.test(newTime.trim())) {
      Alert.alert(
        'Hora no válida',
        'Escribe la hora en formato de 24 horas. Por ejemplo: 08:30 o 14:00.'
      );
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
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la asignatura.';

      Alert.alert('Error al guardar', message);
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
            } catch (err) {
              const message =
                err instanceof Error
                  ? err.message
                  : 'No se pudo eliminar la asignatura.';

              Alert.alert('Error al eliminar', message);
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
  }

  function renderSubject({ item }: { item: Subject }) {
    const deleting = deletingId === item.id;

    return (
      <View style={styles.subjectCard}>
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
            style={styles.editButton}
            onPress={() => openEditSubject(item)}
            disabled={deleting || deletingId !== null}
            accessibilityRole="button"
            accessibilityLabel={`Editar ${item.name}`}
          >
            <Text style={styles.editButtonText}>Editar</Text>
          </Pressable>

          <Pressable
            style={[
              styles.deleteButton,
              deleting && styles.disabledButton,
            ]}
            onPress={() => confirmDelete(item)}
            disabled={deleting || deletingId !== null}
            accessibilityRole="button"
            accessibilityLabel={`Eliminar ${item.name}`}
          >
            <Text style={styles.deleteButtonText}>
              {deleting ? 'Eliminando...' : 'Eliminar'}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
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
            {subjects.length}{' '}
            {subjects.length === 1 ? 'asignatura' : 'asignaturas'}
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
              style={styles.retryButton}
              onPress={loadSubjects}
            >
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={filteredSubjects}
            keyExtractor={(item) => item.id}
            renderItem={renderSubject}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>
                  {search
                    ? 'No se encontraron asignaturas.'
                    : 'Todavía no tienes asignaturas.'}
                </Text>
              </View>
            }
          />
        )}

        <Pressable
          style={[
            styles.addButton,
            (loading || !!error) && styles.disabledButton,
          ]}
          onPress={openNewSubject}
          disabled={loading || !!error}
          accessibilityRole="button"
        >
          <Text style={styles.addButtonText}>
            + Agregar asignatura
          </Text>
        </Pressable>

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
                  style={styles.input}
                  placeholder="Ej. Física"
                  placeholderTextColor={colors.textSecondary}
                  value={newName}
                  onChangeText={setNewName}
                  editable={!saving}
                />

                <Text style={styles.inputLabel}>Código</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej. FIS104"
                  placeholderTextColor={colors.textSecondary}
                  value={newCode}
                  onChangeText={setNewCode}
                  autoCapitalize="characters"
                  editable={!saving}
                />

                <Text style={styles.inputLabel}>Docente</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Nombre del docente"
                  placeholderTextColor={colors.textSecondary}
                  value={newTeacher}
                  onChangeText={setNewTeacher}
                  editable={!saving}
                />

                <Text style={styles.inputLabel}>Día de la semana</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej. Jueves"
                  placeholderTextColor={colors.textSecondary}
                  value={newDay}
                  onChangeText={setNewDay}
                  editable={!saving}
                />

                <Text style={styles.inputLabel}>Hora de inicio</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej. 09:30"
                  placeholderTextColor={colors.textSecondary}
                  value={newTime}
                  onChangeText={setNewTime}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  editable={!saving}
                />

                <Text style={styles.inputLabel}>Sala</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej. Sala 202"
                  placeholderTextColor={colors.textSecondary}
                  value={newRoom}
                  onChangeText={setNewRoom}
                  editable={!saving}
                />

                <Pressable
                  style={[
                    styles.saveButton,
                    saving && styles.disabledButton,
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
                  style={styles.cancelButton}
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
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontFamily: 'FredokaBold',
    fontSize: 26,
    color: colors.text,
  },
  subtitle: {
    fontFamily: 'Fredoka',
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: 4,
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
    marginBottom: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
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
    paddingBottom: 16,
    flexGrow: 1,
  },
  subjectCard: {
    backgroundColor: colors.backgroundElement,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 14,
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
    gap: 10,
    marginTop: 14,
  },
  editButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: colors.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: colors.primary,
  },
  deleteButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: colors.overdueBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: colors.overdueText,
  },
  disabledButton: {
    opacity: 0.55,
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
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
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
    fontFamily: 'FredokaSemiBold',
    fontSize: 15,
    color: '#FFFFFF',
  },
  addButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  addButtonText: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 16,
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 22,
    paddingBottom: 30,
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
  saveButton: {
    minHeight: 50,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  saveButtonText: {
    fontFamily: 'FredokaSemiBold',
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
