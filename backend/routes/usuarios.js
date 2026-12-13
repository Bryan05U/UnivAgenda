import bcrypt from 'bcryptjs';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Readable } from 'node:stream';

import cloudinary from '../config/cloudinary.js';
import verificarToken from '../middleware/auth.js';
import upload, {
  validarImagenReal,
} from '../middleware/upload.js';
import Asignatura from '../models/asignatura.js';
import Evento from '../models/evento.js';
import Tarea from '../models/tarea.js';
import Usuario from '../models/usuario.js';

const router = express.Router();

// Generar token JWT
const generarToken = (usuarioId) => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET no está configurado.');
  }

  return jwt.sign(
    { id: usuarioId },
    secret,
    { expiresIn: '7d' }
  );
};

// Subir fotografía de perfil a Cloudinary.
const subirFotoCloudinary = (archivo) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'univagenda/perfiles',
        resource_type: 'image',
      },
      (error, resultado) => {
        if (error) {
          return reject(error);
        }

        if (!resultado) {
          return reject(
            new Error('Cloudinary no devolvió un resultado.')
          );
        }

        resolve(resultado);
      }
    );

    Readable.from(archivo.buffer).pipe(stream);
  });
};

// Eliminar fotografía de Cloudinary.
const eliminarFotoCloudinary = async (publicId) => {
  if (!publicId) {
    return;
  }

  try {
    const resultado = await cloudinary.uploader.destroy(
      publicId,
      {
        resource_type: 'image',
      }
    );

    if (resultado.result !== 'ok' && resultado.result !== 'not found') {
      console.warn(
        'Cloudinary no pudo eliminar la fotografía:',
        publicId,
        resultado.result
      );
    }
  } catch (error) {
    console.error(
      'Error al eliminar fotografía de perfil:',
      error.message
    );
  }
};

// Registrar usuario y asignar los datos antiguos
router.post('/registro', async (req, res) => {
  let session;

  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Todos los campos son obligatorios.',
      });
    }

    const nombre = name.trim();
    const correo = email.trim().toLowerCase();

    if (nombre.length < 2 || nombre.length > 80) {
      return res.status(400).json({
        message: 'El nombre debe tener entre 2 y 80 caracteres.',
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      return res.status(400).json({
        message: 'Introduce un correo electrónico válido.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: 'La contraseña debe tener al menos 6 caracteres.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    session = await mongoose.startSession();

    let usuario;

    await session.withTransaction(async () => {
      const usuarioExistente = await Usuario.findOne({
        email: correo,
      }).session(session);

      if (usuarioExistente) {
        const error = new Error(
          'Este correo electrónico ya está registrado.'
        );
        error.code = 11000;
        throw error;
      }

      const usuariosCreados = await Usuario.create(
        [{
          name: nombre,
          email: correo,
          password: passwordHash,
        }],
        { session }
      );

      usuario = usuariosCreados[0];

      // Asignar únicamente documentos antiguos sin propietario.
      await Tarea.updateMany(
        { userId: { $exists: false } },
        { $set: { userId: usuario._id } },
        { session }
      );

      await Asignatura.updateMany(
        { userId: { $exists: false } },
        { $set: { userId: usuario._id } },
        { session }
      );

      await Evento.updateMany(
        { userId: { $exists: false } },
        { $set: { userId: usuario._id } },
        { session }
      );
    });

    const token = generarToken(usuario._id.toString());

    return res.status(201).json({
      message: 'Cuenta creada correctamente.',
      token,
      usuario: {
        id: usuario._id,
        name: usuario.name,
        email: usuario.email,
        avatarUrl: usuario.avatarUrl || null,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Este correo electrónico ya está registrado.',
      });
    }

    console.error('Error al registrar usuario:', error);

    return res.status(500).json({
      message: 'No se pudo crear la cuenta.',
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// Iniciar sesión
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'El correo y la contraseña son obligatorios.',
      });
    }

    const usuario = await Usuario.findOne({
      email: email.trim().toLowerCase(),
    }).select('+password');

    if (!usuario) {
      return res.status(401).json({
        message: 'Correo electrónico o contraseña incorrectos.',
      });
    }

    const passwordValida = await bcrypt.compare(
      password,
      usuario.password
    );

    if (!passwordValida) {
      return res.status(401).json({
        message: 'Correo electrónico o contraseña incorrectos.',
      });
    }

    const token = generarToken(usuario._id.toString());

    return res.json({
      message: 'Inicio de sesión correcto.',
      token,
      usuario: {
        id: usuario._id,
        name: usuario.name,
        email: usuario.email,
        avatarUrl: usuario.avatarUrl || null,
      },
    });
  } catch (error) {
    console.error('Error al iniciar sesión:', error);

    return res.status(500).json({
      message: 'No se pudo iniciar sesión.',
    });
  }
});

// Obtener perfil del usuario autenticado
router.get('/perfil', verificarToken, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.user.id);

    if (!usuario) {
      return res.status(404).json({
        message: 'Usuario no encontrado.',
      });
    }

    return res.json({
      usuario: {
        id: usuario._id,
        name: usuario.name,
        email: usuario.email,
        avatarUrl: usuario.avatarUrl || null,
      },
    });
  } catch (error) {
    console.error('Error al obtener perfil:', error);

    return res.status(500).json({
      message: 'No se pudo obtener el perfil.',
    });
  }
});

// Subir o actualizar fotografía de perfil.
router.post('/foto', verificarToken, (req, res) => {
  upload.single('imagen')(req, res, async (error) => {
    if (error) {
      return res.status(400).json({
        message: error.message || 'No se pudo recibir la imagen.',
      });
    }

    validarImagenReal(req, res, async () => {
      let nuevaFoto;

      try {
        const usuario = await Usuario.findById(req.user.id);

        if (!usuario) {
          return res.status(404).json({
            message: 'Usuario no encontrado.',
          });
        }

        const avatarAnterior = usuario.avatarPublicId;

        nuevaFoto = await subirFotoCloudinary(req.file);

        usuario.avatarUrl = nuevaFoto.secure_url;
        usuario.avatarPublicId = nuevaFoto.public_id;

        await usuario.save();

        // Eliminar la fotografía anterior solo después de guardar
        // correctamente la nueva fotografía en MongoDB.
        if (
          avatarAnterior &&
          avatarAnterior !== nuevaFoto.public_id
        ) {
          await eliminarFotoCloudinary(avatarAnterior);
        }

        return res.status(200).json({
          message: 'Fotografía de perfil actualizada correctamente.',
          usuario: {
            id: usuario._id,
            name: usuario.name,
            email: usuario.email,
            avatarUrl: usuario.avatarUrl,
          },
        });
      } catch (errorSubida) {
        console.error(
          'Error al actualizar fotografía de perfil:',
          errorSubida.message
        );

        // Si Cloudinary recibió la imagen pero MongoDB no pudo
        // guardar los cambios, eliminar la imagen recién subida.
        if (nuevaFoto?.public_id) {
          await eliminarFotoCloudinary(nuevaFoto.public_id);
        }

        return res.status(500).json({
          message: 'No se pudo actualizar la fotografía de perfil.',
        });
      }
    });
  });
});


// Eliminar fotografía de perfil.
router.delete('/foto', verificarToken, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.user.id);

    if (!usuario) {
      return res.status(404).json({
        message: 'Usuario no encontrado.',
      });
    }

    const avatarAnterior = usuario.avatarPublicId;

    // Limpiar la fotografía del perfil en MongoDB.
    usuario.avatarUrl = null;
    usuario.avatarPublicId = null;

    await usuario.save();

    // Eliminar la imagen anterior de Cloudinary.
    if (avatarAnterior) {
      await eliminarFotoCloudinary(avatarAnterior);
    }

    return res.status(200).json({
      message: 'Fotografía de perfil eliminada correctamente.',
      usuario: {
        id: usuario._id,
        name: usuario.name,
        email: usuario.email,
        avatarUrl: null,
      },
    });
  } catch (error) {
    console.error(
      'Error al eliminar fotografía de perfil:',
      error
    );

    return res.status(500).json({
      message: 'No se pudo eliminar la fotografía de perfil.',
    });
  }
});


// Registrar token de notificaciones del dispositivo
router.post('/push-token', verificarToken, async (req, res) => {
  try {
    const { expoPushToken } = req.body;

    if (
      typeof expoPushToken !== 'string' ||
      !/^Expo(nent)?PushToken\[[^\]]+\]$/.test(expoPushToken)
    ) {
      return res.status(400).json({
        message: 'El token de notificaciones no es válido.',
      });
    }

    const usuario = await Usuario.findByIdAndUpdate(
      req.user.id,
      {
        $addToSet: {
          expoPushTokens: expoPushToken,
        },
      },
      { new: true }
    );

    if (!usuario) {
      return res.status(404).json({
        message: 'Usuario no encontrado.',
      });
    }

    return res.json({
      message: 'Dispositivo registrado correctamente.',
    });
  } catch (error) {
    console.error('Error al registrar dispositivo:', error);

    return res.status(500).json({
      message: 'No se pudo registrar el dispositivo.',
    });
  }
});

// Eliminar token de notificaciones del dispositivo
router.delete('/push-token', verificarToken, async (req, res) => {
  try {
    const { expoPushToken } = req.body;

    if (
      typeof expoPushToken !== 'string' ||
      !/^Expo(nent)?PushToken\[[^\]]+\]$/.test(expoPushToken)
    ) {
      return res.status(400).json({
        message: 'El token de notificaciones no es válido.',
      });
    }

    const usuario = await Usuario.findByIdAndUpdate(
      req.user.id,
      {
        $pull: {
          expoPushTokens: expoPushToken,
        },
      },
      { new: true }
    );

    if (!usuario) {
      return res.status(404).json({
        message: 'Usuario no encontrado.',
      });
    }

    return res.json({
      message: 'Dispositivo eliminado correctamente.',
    });
  } catch (error) {
    console.error('Error al eliminar dispositivo:', error);

    return res.status(500).json({
      message: 'No se pudo eliminar el dispositivo.',
    });
  }
});

export default router;
