import {
    guardarSesion,
    obtenerToken,
    obtenerUsuario,
    UsuarioSesion,
} from '@/storage/appStorage';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

type RespuestaAuth = {
  message: string;
  token: string;
  usuario: UsuarioSesion;
};

type RespuestaPerfil = {
  usuario: UsuarioSesion;
};

const obtenerURL = () => {
  if (!API_URL) {
    throw new Error(
      'Falta configurar EXPO_PUBLIC_API_URL en el archivo .env'
    );
  }

  return API_URL;
};

async function solicitar<T>(
  ruta: string,
  metodo: string = 'GET',
  datos?: object,
  requiereToken: boolean = false
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (requiereToken) {
    const token = await obtenerToken();

    if (!token) {
      throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.');
    }

    headers.Authorization = `Bearer ${token}`;
  }

  const respuesta = await fetch(`${obtenerURL()}${ruta}`, {
    method: metodo,
    headers,
    body: datos ? JSON.stringify(datos) : undefined,
  });

  const resultado = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    throw new Error(
      resultado?.message || 'No se pudo completar la solicitud.'
    );
  }

  return resultado as T;
}

// Registrar un usuario nuevo.
export async function registrarUsuario(datos: {
  name: string;
  email: string;
  password: string;
}): Promise<UsuarioSesion> {
  const resultado = await solicitar<RespuestaAuth>(
    '/api/usuarios/registro',
    'POST',
    datos
  );

  await guardarSesion(resultado.token, resultado.usuario);

  return resultado.usuario;
}

// Iniciar sesión con una cuenta existente.
export async function iniciarSesion(datos: {
  email: string;
  password: string;
}): Promise<UsuarioSesion> {
  const resultado = await solicitar<RespuestaAuth>(
    '/api/usuarios/login',
    'POST',
    datos
  );

  await guardarSesion(resultado.token, resultado.usuario);

  return resultado.usuario;
}

// Consultar los datos actuales del usuario autenticado.
export async function obtenerPerfil(): Promise<UsuarioSesion> {
  const resultado = await solicitar<RespuestaPerfil>(
    '/api/usuarios/perfil',
    'GET',
    undefined,
    true
  );

  await guardarSesion(
    (await obtenerToken())!,
    resultado.usuario
  );

  return resultado.usuario;
}

// Recuperar el usuario guardado localmente.
export async function obtenerUsuarioSesion(): Promise<UsuarioSesion | null> {
  return obtenerUsuario();
}
