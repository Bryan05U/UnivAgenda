import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import {
  obtenerAsignaturas,
  type Asignatura,
} from '@/services/asignaturas';
import { obtenerUsuarioSesion } from '@/services/auth';
import {
  obtenerEventos,
  type EstadoEvento,
  type Evento,
} from '@/services/eventos';
import {
  obtenerTareas,
  type Tarea,
} from '@/services/tareas';

const colors = Colors.light;

function StatusBadge({
  label,
  background,
  color = colors.text,
}: {
  label: string;
  background: string;
  color?: string;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

function Shortcut({
  icon,
  title,
  onPress,
}: {
  icon: string;
  title: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.shortcut,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
    >
      <Text style={styles.shortcutIcon}>{icon}</Text>
      <Text style={styles.shortcutText}>{title}</Text>
      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
}

function EventCard({
  title,
  subject,
  details,
  status,
}: {
  title: string;
  subject: string;
  details: string;
  status: EstadoEvento;
}) {
  const badgeBackground =
    status === 'Próxima'
      ? colors.upcomingBackground
      : status === 'Completada'
        ? colors.completedBackground
        : colors.pendingBackground;

  const badgeColor =
    status === 'Completada'
      ? colors.completedText
      : colors.text;

  return (
    <View style={styles.eventCard}>
      <View style={styles.eventContent}>
        <Text style={styles.eventTitle}>{title}</Text>
        <Text style={styles.eventMetadata}>{subject}</Text>
        <Text style={styles.eventMetadata}>{details}</Text>
      </View>

      <StatusBadge
        label={status}
        background={badgeBackground}
        color={badgeColor}
      />
    </View>
  );
}

function obtenerFechaLocal(fecha: string): Date {
  const date = new Date(fecha);

  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
}

function formatearFecha(fecha: string): string {
  return new Date(fecha).toLocaleDateString('es-CL', {
    day: 'numeric',
    month: 'short',
  });
}

export default function HomeScreen() {
  const router = useRouter();

  const [nombreUsuario, setNombreUsuario] = useState('estudiante');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [tasks, setTasks] = useState<Tarea[]>([]);
  const [subjects, setSubjects] = useState<Asignatura[]>([]);
  const [events, setEvents] = useState<Evento[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Actualizar nombre y fotografía cada vez que Inicio recibe el foco.
  useFocusEffect(
    useCallback(() => {
      let activo = true;

      const cargarUsuario = async () => {
        try {
          const usuario = await obtenerUsuarioSesion();

          if (activo) {
            if (usuario) {
              setNombreUsuario(
                usuario.name.split(' ')[0] || 'estudiante'
              );
              setAvatarUrl(usuario.avatarUrl || null);
            } else {
              setNombreUsuario('estudiante');
              setAvatarUrl(null);
            }
          }
        } catch (error) {
          console.error(
            'Error al cargar los datos del usuario:',
            error
          );
        }
      };

      cargarUsuario();

      return () => {
        activo = false;
      };
    }, [])
  );

  const loadHomeData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [storedTasks, storedSubjects, storedEvents] =
        await Promise.all([
          obtenerTareas(),
          obtenerAsignaturas(),
          obtenerEventos(),
        ]);

      setTasks(storedTasks);
      setSubjects(storedSubjects);
      setEvents(storedEvents);
    } catch {
      setTasks([]);
      setSubjects([]);
      setEvents([]);

      setError(
        'No pudimos cargar la información. Comprueba tu conexión e inténtalo nuevamente.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHomeData();
    }, [loadHomeData])
  );

  const pendingTasks = tasks.filter(
    (task) => !task.completed
  ).length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingEvents = events
    .filter((event) => {
      const eventDate = obtenerFechaLocal(event.date);

      return (
        event.status !== 'Completada' &&
        eventDate.getTime() >= today.getTime()
      );
    })
    .sort((a, b) => {
      const dateDifference =
        new Date(a.date).getTime() -
        new Date(b.date).getTime();

      return (
        dateDifference ||
        a.time.localeCompare(b.time)
      );
    });

  const upcomingEvaluations = upcomingEvents.filter((event) =>
    /evaluación|prueba|examen|control/i.test(
      `${event.title} ${event.subject}`
    )
  ).length;

  const displayedEvents = upcomingEvents.slice(0, 3);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Encabezado y perfil */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerText}>
              <Text style={styles.greeting}>
                ¡Hola, {nombreUsuario}!
              </Text>
              <Text style={styles.subtitle}>
                Organiza tu semana universitaria.
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.profileButton,
                pressed && styles.pressed,
              ]}
              onPress={() => router.push('/perfil')}
              accessibilityLabel="Mi perfil"
              accessibilityRole="button"
            >
              {avatarUrl ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={styles.profileImage}
                  contentFit="cover"
                  cachePolicy="none"
                />
              ) : (
                <Text style={styles.profileIcon}>♙</Text>
              )}
            </Pressable>
          </View>
        </View>

        {/* Resumen semanal */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>
            Resumen de tu semana
          </Text>

          <View style={styles.summaryNumbers}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryNumber}>
                {loading || error ? '—' : pendingTasks}
              </Text>
              <Text style={styles.summaryLabel}>
                Tareas pendientes
              </Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryItem}>
              <Text style={styles.summaryNumber}>
                {loading || error ? '—' : upcomingEvaluations}
              </Text>
              <Text style={styles.summaryLabel}>
                Evaluaciones próximas
              </Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryItem}>
              <Text style={styles.summaryNumber}>
                {loading || error ? '—' : subjects.length}
              </Text>
              <Text style={styles.summaryLabel}>
                Asignaturas
              </Text>
            </View>
          </View>

          {!loading && !error && (
            <>
              {tasks.length === 0 && (
                <Text style={styles.summaryEmptyText}>
                  Todavía no tienes tareas registradas.
                </Text>
              )}

              {subjects.length === 0 && (
                <Text style={styles.summaryEmptyText}>
                  Todavía no tienes asignaturas registradas.
                </Text>
              )}
            </>
          )}
        </View>

        {/* Accesos directos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Accesos directos
          </Text>

          <View style={styles.shortcutsRow}>
            <Shortcut
              icon="✓"
              title="Mis tareas"
              onPress={() => router.push('/tareas')}
            />

            <Shortcut
              icon="▦"
              title="Calendario"
              onPress={() => router.push('/calendario')}
            />
          </View>
        </View>

        {/* Próximos eventos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Próximos eventos
          </Text>

          <View style={styles.eventsList}>
            {loading ? (
              <View style={styles.emptyCard}>
                <ActivityIndicator
                  size="large"
                  color={colors.primary}
                />
                <Text style={styles.emptyText}>
                  Cargando información...
                </Text>
              </View>
            ) : error ? (
              <View style={styles.emptyCard}>
                <Text style={styles.errorText}>
                  {error}
                </Text>

                <Pressable
                  style={({ pressed }) => [
                    styles.retryButton,
                    pressed && styles.pressed,
                  ]}
                  onPress={loadHomeData}
                  accessibilityRole="button"
                >
                  <Text style={styles.retryText}>
                    Reintentar
                  </Text>
                </Pressable>
              </View>
            ) : displayedEvents.length > 0 ? (
              displayedEvents.map((event) => (
                <EventCard
                  key={event._id}
                  title={event.title}
                  subject={event.subject}
                  details={`${formatearFecha(event.date)} · ${event.time}`}
                  status={event.status}
                />
              ))
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  No tienes eventos próximos.
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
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
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 6,
  },
  greeting: {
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
  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.upcomingBackground,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  profileImage: {
    width: '100%',
    height: '100%',
  },
  profileIcon: {
    fontSize: 27,
    color: colors.primary,
  },
  summaryCard: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 20,
    gap: 20,
  },
  summaryTitle: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 18,
    color: '#FFFFFF',
  },
  summaryNumbers: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryItem: {
    flex: 1,
    gap: 4,
  },
  summaryNumber: {
    fontFamily: 'FredokaBold',
    fontSize: 28,
    color: '#FFFFFF',
  },
  summaryLabel: {
    fontFamily: 'Fredoka',
    fontSize: 12,
    color: '#FFFFFF',
  },
  summaryDivider: {
    width: 1,
    height: 48,
    backgroundColor: '#FFFFFF',
    opacity: 0.45,
    marginHorizontal: 8,
  },
  summaryEmptyText: {
    fontFamily: 'Fredoka',
    fontSize: 13,
    lineHeight: 19,
    color: '#FFFFFF',
    opacity: 0.9,
  },
  section: {
    gap: 14,
  },
  sectionTitle: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 20,
    color: colors.text,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  shortcut: {
    flex: 1,
    minHeight: 76,
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  shortcutIcon: {
    fontSize: 22,
    color: colors.primary,
  },
  shortcutText: {
    flex: 1,
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: colors.text,
  },
  arrow: {
    fontSize: 24,
    color: colors.textSecondary,
  },
  eventsList: {
    gap: 12,
  },
  eventCard: {
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  eventContent: {
    gap: 4,
  },
  eventTitle: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 16,
    color: colors.text,
  },
  eventMetadata: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 100,
  },
  badgeText: {
    fontFamily: 'FredokaMedium',
    fontSize: 12,
  },
  emptyCard: {
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 18,
    gap: 12,
    alignItems: 'flex-start',
  },
  emptyText: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
  },
  errorText: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.overdueText,
  },
  retryButton: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  retryText: {
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
  },
});
