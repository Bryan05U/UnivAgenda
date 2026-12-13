import express from 'express';
import mongoose from 'mongoose';
import { Readable } from 'node:stream';
import cloudinary from '../config/cloudinary.js';
import verificarToken from '../middleware/auth.js';
import upload from '../middleware/upload.js';
import Tarea from '../models/tarea.js';

const router = express.Router();
router.use(verificarToken);

const camposPermitidos = [
  'title',
  'subject',
  'details',
  'dueDate',
  'dueTime',
  'priority',
  'completed',
  'imageUrl',
];

const validarCampos = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'El cuerpo de la solicitud debe ser un objeto válido';
  }

  const camposRecibidos = Object.keys(body);

  if (camposRecibidos.length === 0) {
    return 'Debes enviar al menos un campo';
  }

  const campoNoPermitido = camposRecibidos.find(
    (campo) => !camposPermitidos.includes(campo)
  );

  if (campoNoPermitido) {
    return `El campo "${campoNoPermitido}" no está permitido`;
  }

  return null;
};

// Sube una imagen a Cloudinary.
const subirImagenCloudinary = (archivo) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'univagenda/tareas',
        resource_type: 'image',
      },
      (error, resultado) => {
        if (error) {
          return reject(error);
        }

        resolve(resultado);
      }
    );

    Readable.from(archivo.buffer).pipe(stream);
  });
};

// Obtiene el public_id a partir de una URL de Cloudinary.
const obtenerPublicId = (imageUrl) => {
  try {
    const url = new URL(imageUrl);
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;

    if (
      url.hostname !== 'res.cloudinary.com' ||
      !cloudName
    ) {
      return null;
    }

    const partes = url.pathname.split('/').filter(Boolean);

    if (partes[0] !== cloudName) {
      return null;
    }

    const indiceUpload = partes.indexOf('upload');

    if (
      indiceUpload === -1 ||
      partes[indiceUpload - 1] !== 'image'
    ) {
      return null;
    }

    const rutaImagen = partes.slice(indiceUpload + 1);

    if (/^v\d+$/.test(rutaImagen[0] || '')) {
      rutaImagen.shift();
    }

    if (rutaImagen.length === 0) {
      return null;
    }

    const ultimoIndice = rutaImagen.length - 1;

    rutaImagen[ultimoIndice] = rutaImagen[ultimoIndice].replace(
      /\.[^.]+$/,
      ''
    );

    return rutaImagen.join('/');
  } catch {
    return null;
  }
};

// Elimina una imagen solamente si ninguna otra tarea la utiliza.
const eliminarImagenSiNoSeUtiliza = async (
  imageUrl,
  tareaId = null
) => {
  if (!imageUrl) {
    return;
  }

  try {
    const filtro = {
      imageUrl,
    };

    if (tareaId) {
      filtro._id = { $ne: tareaId };
    }

    const imagenEnUso = await Tarea.exists(filtro);

    if (imagenEnUso) {
      console.log(
        'La imagen se conserva porque otra tarea todavía la utiliza'
      );
      return;
    }

    const publicId = obtenerPublicId(imageUrl);

    if (!publicId) {
      console.warn(
        'No se pudo obtener el public_id de la imagen:',
        imageUrl
      );
      return;
    }

    const resultado = await cloudinary.uploader.destroy(
      publicId,
      {
        resource_type: 'image',
      }
    );

    if (resultado.result === 'ok') {
      console.log(
        `Imagen eliminada de Cloudinary: ${publicId}`
      );
    } else {
      console.warn(
        `Cloudinary no eliminó la imagen: ${publicId}`,
        resultado.result
      );
    }
  } catch (error) {
    console.error(
      'Error al eliminar imagen de Cloudinary:',
      error.message
    );
  }
};

// GET: consultar todas las tareas.
router.get('/', async (req, res) => {
  try {
    const { completed, subject, priority } = req.query;
    const filter = {
      userId: req.user.id,
    };

    if (completed !== undefined) {
      if (!['true', 'false'].includes(completed)) {
        return res.status(400).json({
          message: 'El filtro completed debe ser true o false',
        });
      }

      filter.completed = completed === 'true';
    }

    if (subject) {
      filter.subject = subject;
    }

    if (priority !== undefined) {
      if (!['baja', 'media', 'alta'].includes(priority)) {
        return res.status(400).json({
          message: 'La prioridad debe ser baja, media o alta',
        });
      }

      filter.priority = priority;
    }

    const tareas = await Tarea.find(filter).sort({ dueDate: 1 });

    res.json(tareas);
  } catch (error) {
    console.error('Error al consultar tareas:', error.message);

    res.status(500).json({
      message: 'Error al consultar las tareas',
    });
  }
});

// GET: consultar una tarea por ID.
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'El identificador de la tarea no es válido',
      });
    }

    const tarea = await Tarea.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!tarea) {
      return res.status(404).json({
        message: 'Tarea no encontrada',
      });
    }

    res.json(tarea);
  } catch (error) {
    console.error('Error al consultar tarea:', error.message);

    res.status(500).json({
      message: 'Error al consultar la tarea',
    });
  }
});

// POST: subir fotografía a Cloudinary.
router.post('/imagen', (req, res) => {
  upload.single('imagen')(req, res, async (error) => {
    if (error) {
      return res.status(400).json({
        message: error.message || 'No se pudo recibir la imagen',
      });
    }

    validarImagenReal(req, res, async () => {
      try {
        const resultado = await subirImagenCloudinary(req.file);

        res.status(201).json({
          message: 'Imagen subida correctamente',
          imageUrl: resultado.secure_url,
          publicId: resultado.public_id,
        });
      } catch (errorSubida) {
        console.error('Error al subir imagen:', errorSubida.message);

        res.status(500).json({
          message: 'No se pudo subir la imagen a Cloudinary',
        });
      }
    });
  });
});

// POST: registrar una tarea.
router.post('/', async (req, res) => {
  try {
    const errorCampos = validarCampos(req.body);

    if (errorCampos) {
      return res.status(400).json({
        message: errorCampos,
      });
    }

    const tarea = new Tarea({
      ...req.body,
      userId: req.user.id,
    });

    const nuevaTarea = await tarea.save();

    res.status(201).json({
      message: 'Tarea registrada correctamente',
      tarea: nuevaTarea,
    });
  } catch (error) {
    if (
      error.name === 'ValidationError' ||
      error.name === 'CastError'
    ) {
      return res.status(400).json({
        message: 'Los datos de la tarea no son válidos',
        errors: error.errors
          ? Object.values(error.errors).map((item) => item.message)
          : [error.message],
      });
    }

    console.error('Error al registrar tarea:', error.message);

    res.status(500).json({
      message: 'Error al registrar la tarea',
    });
  }
});

// PUT: actualizar una tarea.
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'El identificador de la tarea no es válido',
      });
    }

    const errorCampos = validarCampos(req.body);

    if (errorCampos) {
      return res.status(400).json({
        message: errorCampos,
      });
    }

    const tarea = await Tarea.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!tarea) {
      return res.status(404).json({
        message: 'Tarea no encontrada',
      });
    }

    const imagenAnterior = tarea.imageUrl;

    Object.assign(tarea, req.body);

    const tareaActualizada = await tarea.save();

    if (
      imagenAnterior &&
      imagenAnterior !== tareaActualizada.imageUrl
    ) {
      await eliminarImagenSiNoSeUtiliza(
        imagenAnterior,
        tareaActualizada._id
      );
    }

    res.json({
      message: 'Tarea actualizada correctamente',
      tarea: tareaActualizada,
    });
  } catch (error) {
    if (
      error.name === 'ValidationError' ||
      error.name === 'CastError'
    ) {
      return res.status(400).json({
        message: 'Los datos enviados no son válidos',
        errors: error.errors
          ? Object.values(error.errors).map((item) => item.message)
          : [error.message],
      });
    }

    console.error('Error al actualizar tarea:', error.message);

    res.status(500).json({
      message: 'Error al actualizar la tarea',
    });
  }
});

// DELETE: eliminar una tarea.
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'El identificador de la tarea no es válido',
      });
    }

    const tarea = await Tarea.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!tarea) {
      return res.status(404).json({
        message: 'Tarea no encontrada',
      });
    }

    if (tarea.imageUrl) {
      await eliminarImagenSiNoSeUtiliza(
        tarea.imageUrl,
        tarea._id
      );
    }

    res.json({
      message: 'Tarea eliminada correctamente',
    });
  } catch (error) {
    console.error('Error al eliminar tarea:', error.message);

    res.status(500).json({
      message: 'Error al eliminar la tarea',
    });
  }
});

export default router;
