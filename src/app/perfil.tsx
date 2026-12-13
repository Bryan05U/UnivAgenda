import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import {
  actualizarFotoPerfil,
  eliminarFotoPerfil,
  obtenerPerfil,
} from '@/services/auth';
import { obtenerEventos } from '@/services/eventos';
import {
  programarRecordatoriosEvento,
  programarRecordatoriosTarea,
  solicitarPermisosNotificaciones,
} from '@/services/notificaciones';
import { obtenerTareas } from '@/services/tareas';
import {
  eliminarSesion,
  guardarPreferenciaNotificaciones,
  obtenerPreferenciaNotificaciones,
  UsuarioSesion,
} from '@/storage/appStorage';

const colors = Colors.light;

export default function ProfileScreen() {
  const router = useRouter();

  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [eliminandoFoto, setEliminandoFoto] = useState(false);

  const [notificacionesActivas, setNotificacionesActivas] =
    useState(false);
  const [cargandoNotificaciones, setCargandoNotificaciones] =
    useState(true);

  const operacionFotoActiva = subiendoFoto || eliminandoFoto;

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    await Promise.all([
      cargarPerfil(),
      comprobarNotificaciones(),
    ]);
  };

  const cargarPerfil = async () => {
    try {
      setCargando(true);
      setError('');

      const datosUsuario = await obtenerPerfil();
      setUsuario(datosUsuario);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'No se pudo cargar tu información.'
      );
    } finally {
      setCargando(false);
    }
  };

  // Seleccionar una fotografía desde la galería.
  const seleccionarFoto = async () => {
    if (operacionFotoActiva || cargando) {
      return;
    }

    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (resultado.canceled || !resultado.assets?.length) {
        return;
      }

      const imagenSeleccionada = resultado.assets[0];

      if (
        imagenSeleccionada.fileSize &&
        imagenSeleccionada.fileSize > 5 * 1024 * 1024
      ) {
        Alert.alert(
          'Imagen demasiado grande',
          'Selecciona una fotografía que no supere los 5 MB.'
        );
        return;
      }

      await subirFoto(imagenSeleccionada.uri);
    } catch (error) {
      console.error('Error al seleccionar fotografía:', error);

      Alert.alert(
        'No se pudo seleccionar la imagen',
        'Inténtalo nuevamente desde la galería.'
      );
    }
  };

  // Subir la fotografía a Cloudinary y actualizar el perfil.
  const subirFoto = async (imagenUri: string) => {
    try {
      setSubiendoFoto(true);

      const usuarioActualizado =
        await actualizarFotoPerfil(imagenUri);

      setUsuario(usuarioActualizado);

      Alert.alert(
        'Fotografía actualizada',
        'Tu foto de perfil se guardó correctamente en tu cuenta.'
      );
    } catch (error) {
      Alert.alert(
        'No se pudo actualizar la fotografía',
        error instanceof Error
          ? error.message
          : 'Ocurrió un problema al subir tu fotografía.'
      );
    } finally {
      setSubiendoFoto(false);
    }
  };

  // Eliminar la fotografía de Cloudinary y MongoDB.
  const confirmarEliminarFoto = () => {
    if (!usuario?.avatarUrl || operacionFotoActiva || cargando) {
      return;
    }

    Alert.alert(
      'Eliminar fotografía',
      '¿Estás seguro de que deseas quitar tu fotografía de perfil?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: eliminarFoto,
        },
      ]
    );
  };

  const eliminarFoto = async () => {
    try {
      setEliminandoFoto(true);

      const usuarioActualizado = await eliminarFotoPerfil();

      setUsuario(usuarioActualizado);

      Alert.alert(
        'Fotografía eliminada',
        'Tu fotografía se eliminó correctamente. Ahora se mostrará el avatar predeterminado.'
      );
    } catch (error) {
      Alert.alert(
        'No se pudo eliminar la fotografía',
        error instanceof Error
          ? error.message
          : 'Ocurrió un problema al eliminar tu fotografía.'
      );
    } finally {
      setEliminandoFoto(false);
    }
  };

  // Sincronizar los recordatorios de tareas y eventos.
  const sincronizarRecordatorios = async () => {
    const [tareas, eventos] = await Promise.all([
      obtenerTareas(),
      obtenerEventos(),
    ]);

    const resultados = await Promise.allSettled([
      ...tareas.map((tarea) =>
        programarRecordatoriosTarea(tarea)
      ),
      ...eventos.map((evento) =>
        programarRecordatoriosEvento(evento)
      ),
    ]);

    const fallidos = resultados.filter(
      (resultado) => resultado.status === 'rejected'
    );

    return {
      tareas: tareas.length,
      eventos: eventos.length,
      fallidos: fallidos.length,
    };
  };

  // Comprobar el estado de las notificaciones.
  const comprobarNotificaciones = async () => {
    try {
      setCargandoNotificaciones(true);

      const preferencia =
        await obtenerPreferenciaNotificaciones();

      const permisos =
        await Notifications.getPermissionsAsync();

      const activadas =
        preferencia && permisos.status === 'granted';

      setNotificacionesActivas(activadas);

      if (preferencia && !activadas) {
        await guardarPreferenciaNotificaciones(false);
      }

      if (activadas) {
        try {
          await sincronizarRecordatorios();
        } catch (error) {
          console.warn(
            'No se pudieron sincronizar los recordatorios:',
            error
          );
        }
      }
    } catch (error) {
      console.error(
        'Error al comprobar las notificaciones:',
        error
      );

      setNotificacionesActivas(false);
    } finally {
      setCargandoNotificaciones(false);
    }
  };

  // Activar las notificaciones.
  const activarNotificaciones = async () => {
    try {
      setCargandoNotificaciones(true);

      const permisos =
        await solicitarPermisosNotificaciones();

      if (!permisos) {
        await guardarPreferenciaNotificaciones(false);
        setNotificacionesActivas(false);

        Alert.alert(
          'Permiso no concedido',
          'Necesitas permitir las notificaciones en los ajustes de tu dispositivo para recibir avisos de UnivAgenda.'
        );

        return;
      }

      await guardarPreferenciaNotificaciones(true);
      setNotificacionesActivas(true);

      try {
        const resultado = await sincronizarRecordatorios();

        if (resultado.fallidos > 0) {
          Alert.alert(
            'Notificaciones activadas',
            'Algunos recordatorios no pudieron programarse. Comprueba tu conexión e inténtalo nuevamente.'
          );
        } else {
          Alert.alert(
            'Notificaciones activadas',
            `Se sincronizaron ${resultado.tareas} tareas y ${resultado.eventos} eventos. Recibirás avisos 24 horas y 1 hora antes, cuando corresponda.`
          );
        }
      } catch (error) {
        console.error(
          'Error al sincronizar los recordatorios:',
          error
        );

        Alert.alert(
          'Notificaciones activadas',
          'No pudimos recuperar tus tareas y eventos. Comprueba tu conexión e inténtalo nuevamente.'
        );
      }
    } catch (error) {
      Alert.alert(
        'No se pudieron activar',
        error instanceof Error
          ? error.message
          : 'Ocurrió un problema al activar las notificaciones.'
      );
    } finally {
      setCargandoNotificaciones(false);
    }
  };

  // Desactivar las notificaciones.
  const desactivarNotificaciones = async () => {
    try {
      setCargandoNotificaciones(true);

      await Notifications.cancelAllScheduledNotificationsAsync();
      await guardarPreferenciaNotificaciones(false);

      setNotificacionesActivas(false);

      Alert.alert(
        'Notificaciones desactivadas',
        'Se cancelaron los recordatorios programados de UnivAgenda en este dispositivo.'
      );
    } catch (error) {
      Alert.alert(
        'No se pudieron desactivar',
        error instanceof Error
          ? error.message
          : 'Ocurrió un problema al desactivar las notificaciones.'
      );
    } finally {
      setCargandoNotificaciones(false);
    }
  };

  // Gestionar la activación o desactivación.
  const handleNotificaciones = () => {
    if (cargandoNotificaciones) {
      return;
    }

    if (notificacionesActivas) {
      Alert.alert(
        'Desactivar notificaciones',
        '¿Quieres dejar de recibir avisos de tus tareas y eventos?',
        [
          {
            text: 'Cancelar',
            style: 'cancel',
          },
          {
            text: 'Desactivar',
            style: 'destructive',
            onPress: desactivarNotificaciones,
          },
        ]
      );
    } else {
      Alert.alert(
        'Activar notificaciones',
        '¿Quieres recibir recordatorios de tus tareas y actividades?',
        [
          {
            text: 'Ahora no',
            style: 'cancel',
          },
          {
            text: 'Activar',
            onPress: activarNotificaciones,
          },
        ]
      );
    }
  };

  // Cerrar sesión y cancelar los recordatorios del dispositivo.
  const handleLogout = () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Estás seguro de que deseas cerrar tu sesión?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            try {
              await Notifications.cancelAllScheduledNotificationsAsync();

              await guardarPreferenciaNotificaciones(false);
              await eliminarSesion();

              router.replace('/login');
            } catch {
              Alert.alert(
                'Error',
                'No se pudo cerrar la sesión correctamente. Inténtalo nuevamente.'
              );
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Encabezado */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          <Text style={styles.title}>Mi perfil</Text>
        </View>

        <Text style={styles.subtitle}>
          Administra tu información personal y tus preferencias.
        </Text>

        {/* Fotografía e información principal */}
        <View style={styles.profileCard}>
          <Pressable
            style={styles.avatarContainer}
            onPress={seleccionarFoto}
            disabled={cargando || operacionFotoActiva}
            accessibilityRole="button"
            accessibilityLabel="Cambiar fotografía de perfil"
          >
            <View style={styles.avatar}>
              {usuario?.avatarUrl ? (
                <Image
                  source={{ uri: usuario.avatarUrl }}
                  style={styles.avatarImage}
                  contentFit="cover"
                  cachePolicy="none"
                />
              ) : (
                <Text style={styles.avatarText}>♙</Text>
              )}
            </View>

            <View style={styles.cameraButton}>
              {operacionFotoActiva ? (
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
              ) : (
                <Text style={styles.cameraIcon}>✎</Text>
              )}
            </View>
          </Pressable>

          <Text style={styles.changePhotoText}>
            {subiendoFoto
              ? 'Actualizando fotografía...'
              : eliminandoFoto
                ? 'Eliminando fotografía...'
                : 'Toca tu foto para cambiarla'}
          </Text>

          {usuario?.avatarUrl && !cargando && (
            <Pressable
              style={({ pressed }) => [
                styles.removePhotoButton,
                pressed && styles.pressed,
                operacionFotoActiva && styles.disabledButton,
              ]}
              onPress={confirmarEliminarFoto}
              disabled={operacionFotoActiva}
              accessibilityRole="button"
              accessibilityLabel="Eliminar fotografía de perfil"
            >
              {eliminandoFoto ? (
                <ActivityIndicator
                  size="small"
                  color={colors.overdueText}
                />
              ) : (
                <Text style={styles.removePhotoText}>
                  Eliminar fotografía
                </Text>
              )}
            </Pressable>
          )}

          {cargando ? (
            <ActivityIndicator
              size="small"
              color={colors.primary}
              style={styles.loading}
            />
          ) : (
            <>
              <Text style={styles.name}>
                {usuario?.name || 'Usuario'}
              </Text>

              <Text style={styles.role}>
                Cuenta UnivAgenda
              </Text>
            </>
          )}
        </View>

        {/* Información de la cuenta */}
        <Text style={styles.sectionTitle}>Mi cuenta</Text>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Nombre</Text>

            <Text style={styles.infoValue}>
              {cargando
                ? 'Cargando...'
                : usuario?.name || 'No disponible'}
            </Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Correo</Text>

            <Text style={styles.infoValue}>
              {cargando
                ? 'Cargando...'
                : usuario?.email || 'No disponible'}
            </Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>

            <Pressable
              onPress={cargarPerfil}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>Reintentar</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Preferencias */}
        <Text style={styles.sectionTitle}>Preferencias</Text>

        <View style={styles.card}>
          <Pressable
            style={styles.option}
            onPress={handleNotificaciones}
            disabled={cargandoNotificaciones}
            accessibilityRole="button"
          >
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>
                Notificaciones
              </Text>

              <Text style={styles.optionDescription}>
                {cargandoNotificaciones
                  ? 'Comprobando estado...'
                  : notificacionesActivas
                    ? 'Recordatorios activados'
                    : 'Recordatorios desactivados'}
              </Text>
            </View>

            {cargandoNotificaciones ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <View
                style={[
                  styles.statusBadge,
                  notificacionesActivas
                    ? styles.statusActive
                    : styles.statusInactive,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    notificacionesActivas
                      ? styles.statusActiveText
                      : styles.statusInactiveText,
                  ]}
                >
                  {notificacionesActivas
                    ? 'Activadas'
                    : 'Desactivadas'}
                </Text>
              </View>
            )}
          </Pressable>

          <View style={styles.separator} />

          <View style={styles.option}>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>
                Recordatorios
              </Text>

              <Text style={styles.optionDescription}>
                Avisos 24 horas y 1 hora antes de cada vencimiento.
              </Text>
            </View>

            <Text style={styles.optionIcon}>◷</Text>
          </View>
        </View>

        {/* Información de la aplicación */}
        <Text style={styles.sectionTitle}>
          Acerca de UnivAgenda
        </Text>

        <View style={styles.card}>
          <View style={styles.option}>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>
                Aplicación
              </Text>

              <Text style={styles.optionDescription}>
                UnivAgenda
              </Text>
            </View>

            <Text style={styles.optionIcon}>▣</Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.option}>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>
                Versión
              </Text>

              <Text style={styles.optionDescription}>
                1.0.0
              </Text>
            </View>
          </View>

          <View style={styles.separator} />

          <View style={styles.descriptionContainer}>
            <Text style={styles.description}>
              Organiza tus tareas, asignaturas y actividades
              académicas en un solo lugar.
            </Text>
          </View>
        </View>

        {/* Cerrar sesión */}
        <Pressable
          style={[
            styles.logoutButton,
            (cargando || operacionFotoActiva) && styles.disabledButton,
          ]}
          onPress={handleLogout}
          disabled={cargando || operacionFotoActiva}
          accessibilityRole="button"
          accessibilityLabel="Cerrar sesión"
        >
          <Text style={styles.logoutText}>
            Cerrar sesión
          </Text>
        </Pressable>

        <Text style={styles.footer}>
          UnivAgenda · Tu organización académica
        </Text>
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
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backButton: {
    width: 32,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontFamily: 'Fredoka',
    fontSize: 34,
    lineHeight: 38,
    color: colors.primary,
  },
  title: {
    fontFamily: 'FredokaBold',
    fontSize: 24,
    color: colors.text,
  },
  subtitle: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 24,
  },
  profileCard: {
    backgroundColor: colors.backgroundElement,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    padding: 24,
    marginBottom: 28,
  },
  avatarContainer: {
    width: 88,
    height: 88,
    position: 'relative',
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.upcomingBackground,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontSize: 46,
    color: colors.primary,
  },
  cameraButton: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.backgroundElement,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraIcon: {
    fontSize: 17,
    color: '#FFFFFF',
  },
  changePhotoText: {
    fontFamily: 'Fredoka',
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 12,
  },
  removePhotoButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 8,
  },
  removePhotoText: {
    fontFamily: 'FredokaMedium',
    fontSize: 13,
    color: colors.overdueText,
  },
  loading: {
    marginTop: 18,
  },
  name: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 20,
    color: colors.text,
    marginTop: 12,
    textAlign: 'center',
  },
  role: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  sectionTitle: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 18,
    color: colors.text,
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: colors.backgroundElement,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  infoRow: {
    minHeight: 58,
    justifyContent: 'center',
    gap: 3,
  },
  infoLabel: {
    fontFamily: 'Fredoka',
    fontSize: 13,
    color: colors.textSecondary,
  },
  infoValue: {
    fontFamily: 'FredokaMedium',
    fontSize: 15,
    color: colors.text,
  },
  card: {
    backgroundColor: colors.backgroundElement,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    marginBottom: 26,
  },
  option: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  optionContent: {
    flex: 1,
    gap: 3,
  },
  optionTitle: {
    fontFamily: 'FredokaMedium',
    fontSize: 15,
    color: colors.text,
  },
  optionDescription: {
    fontFamily: 'Fredoka',
    fontSize: 12,
    color: colors.textSecondary,
  },
  optionIcon: {
    fontSize: 22,
    color: colors.primary,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusActive: {
    backgroundColor: colors.backgroundSelected,
  },
  statusInactive: {
    backgroundColor: colors.background,
  },
  statusText: {
    fontFamily: 'FredokaMedium',
    fontSize: 12,
  },
  statusActiveText: {
    color: colors.primary,
  },
  statusInactiveText: {
    color: colors.textSecondary,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
  },
  descriptionContainer: {
    paddingVertical: 16,
  },
  description: {
    fontFamily: 'Fredoka',
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  errorContainer: {
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
  },
  errorText: {
    fontFamily: 'Fredoka',
    fontSize: 13,
    color: '#DC2626',
    textAlign: 'center',
  },
  retryButton: {
    alignSelf: 'center',
    padding: 10,
    marginTop: 4,
  },
  retryText: {
    fontFamily: 'FredokaMedium',
    fontSize: 14,
    color: colors.primary,
  },
  logoutButton: {
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.overdueText,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  disabledButton: {
    opacity: 0.5,
  },
  logoutText: {
    fontFamily: 'FredokaMedium',
    fontSize: 16,
    color: colors.overdueText,
  },
  footer: {
    fontFamily: 'Fredoka',
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 22,
  },
  pressed: {
    opacity: 0.7,
  },
});
