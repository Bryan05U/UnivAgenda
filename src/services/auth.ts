import { solicitarAPI } from '@/services/api';
import {
  guardarSesion,
  obtenerToken,
  obtenerUsuario,
  UsuarioSesion,
} from '@/storage/appStorage';
import { File } from 'expo-file-system';

type RespuestaAuth = {
  message: string;
  token: string;
  usuario: UsuarioSesion;
};

type RespuestaPerfil = {
  usuario: UsuarioSesion;
};

type RespuestaFoto = {
  message: string;
  usuario: UsuarioSesion;
};

// Registrar un usuario nuevo.
export async function registrarUsuario(datos: {
  name: string;
  email: string;
  password: string;
}): Promise<UsuarioSesion> {
  const resultado = await solicitarAPI<RespuestaAuth>(
    '/api/usuarios/registro',
    {
      metodo: 'POST',
      datos,
      token: false,
    }
  );

  await guardarSesion(resultado.token, resultado.usuario);

  return resultado.usuario;
}

// Iniciar sesión con una cuenta existente.
export async function iniciarSesion(datos: {
  email: string;
  password: string;
}): Promise<UsuarioSesion> {
  const resultado = await solicitarAPI<RespuestaAuth>(
    '/api/usuarios/login',
    {
      metodo: 'POST',
      datos,
      token: false,
    }
  );

  await guardarSesion(resultado.token, resultado.usuario);

  return resultado.usuario;
}

// Consultar los datos actuales del usuario autenticado.
export async function obtenerPerfil(): Promise<UsuarioSesion> {
  const resultado = await solicitarAPI<RespuestaPerfil>(
    '/api/usuarios/perfil'
  );

  const token = await obtenerToken();

  if (token) {
    await guardarSesion(token, resultado.usuario);
  }

  return resultado.usuario;
}

// Subir o actualizar la fotografía de perfil.
export async function actualizarFotoPerfil(
  imagenUri: string
): Promise<UsuarioSesion> {
  const nombreArchivo =
    imagenUri.split('/').pop() || 'perfil.jpg';

  const archivo = new File(imagenUri);
  const formulario = new FormData();

  formulario.append('imagen', archivo, nombreArchivo);

  const resultado = await solicitarAPI<RespuestaFoto>(
    '/api/usuarios/foto',
    {
      metodo: 'POST',
      datos: formulario,
      formulario: true,
    }
  );

  if (!resultado.usuario) {
    throw new Error(
      'El servidor no devolvió los datos actualizados del perfil.'
    );
  }

  const token = await obtenerToken();

  if (!token) {
    throw new Error(
      'Tu sesión ha expirado. Inicia sesión nuevamente.'
    );
  }

  await guardarSesion(token, resultado.usuario);

  return resultado.usuario;
}

// Eliminar la fotografía de perfil.
export async function eliminarFotoPerfil(): Promise<UsuarioSesion> {
  const resultado = await solicitarAPI<RespuestaFoto>(
    '/api/usuarios/foto',
    {
      metodo: 'DELETE',
    }
  );

  if (!resultado.usuario) {
    throw new Error(
      'El servidor no devolvió los datos actualizados del perfil.'
    );
  }

  const token = await obtenerToken();

  if (!token) {
    throw new Error(
      'Tu sesión ha expirado. Inicia sesión nuevamente.'
    );
  }

  await guardarSesion(token, resultado.usuario);

  return resultado.usuario;
}

// Recuperar el usuario guardado localmente.
export async function obtenerUsuarioSesion(): Promise<UsuarioSesion | null> {
  return obtenerUsuario();
}
