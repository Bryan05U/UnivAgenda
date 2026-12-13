import AsyncStorage from '@react-native-async-storage/async-storage';

export type UsuarioSesion = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
};

const STORAGE_KEYS = {
  tasks: '@univagenda/tasks',
  calendarEvents: '@univagenda/calendarEvents',
  subjects: '@univagenda/subjects',
  token: '@univagenda/token',
  user: '@univagenda/user',
  notificationsEnabled: '@univagenda/notificationsEnabled',
};

export async function saveData<T>(
  key: string,
  data: T
): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error('Error al guardar los datos:', error);
  }
}

export async function loadData<T>(
  key: string,
  fallback: T
): Promise<T> {
  try {
    const storedData = await AsyncStorage.getItem(key);

    if (storedData !== null) {
      return JSON.parse(storedData) as T;
    }

    return fallback;
  } catch (error) {
    console.error('Error al cargar los datos:', error);
    return fallback;
  }
}

export async function guardarPreferenciaNotificaciones(
  activadas: boolean
): Promise<void> {
  await AsyncStorage.setItem(
    STORAGE_KEYS.notificationsEnabled,
    String(activadas)
  );
}

export async function obtenerPreferenciaNotificaciones(): Promise<boolean> {
  const preferencia = await AsyncStorage.getItem(
    STORAGE_KEYS.notificationsEnabled
  );

  return preferencia === 'true';
}

export async function guardarSesion(
  token: string,
  usuario: UsuarioSesion
): Promise<void> {
  await AsyncStorage.multiSet([
    [STORAGE_KEYS.token, token],
    [STORAGE_KEYS.user, JSON.stringify(usuario)],
  ]);
}

export async function obtenerToken(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.token);
}

export async function obtenerUsuario(): Promise<UsuarioSesion | null> {
  const usuario = await AsyncStorage.getItem(STORAGE_KEYS.user);

  if (!usuario) {
    return null;
  }

  return JSON.parse(usuario) as UsuarioSesion;
}

export async function eliminarSesion(): Promise<void> {
  await AsyncStorage.multiRemove([
    STORAGE_KEYS.token,
    STORAGE_KEYS.user,
  ]);
}

export const StorageKeys = STORAGE_KEYS;
