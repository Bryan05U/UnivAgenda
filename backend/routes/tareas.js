import express from 'express';
import mongoose from 'mongoose';
import { Readable } from 'node:stream';
import cloudinary from '../config/cloudinary.js';
import upload from '../middleware/upload.js';
import Tarea from '../models/tarea.js';

const router = express.Router();

const camposPermitidos = [
  'title',
  'subject',
  'details',
  'dueDate',
  'dueTime',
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

// GET: consultar todas las tareas.
router.get('/', async (req, res) => {
  try {
    const { completed, subject } = req.query;
    const filter = {};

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

    const tarea = await Tarea.findById(req.params.id);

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

    if (!req.file) {
      return res.status(400).json({
        message: 'Debes seleccionar una imagen',
      });
    }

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

// POST: registrar una tarea.
router.post('/', async (req, res) => {
  try {
    const errorCampos = validarCampos(req.body);

    if (errorCampos) {
      return res.status(400).json({
        message: errorCampos,
      });
    }

    const tarea = new Tarea(req.body);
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

    const tarea = await Tarea.findById(req.params.id);

    if (!tarea) {
      return res.status(404).json({
        message: 'Tarea no encontrada',
      });
    }

    Object.assign(tarea, req.body);

    const tareaActualizada = await tarea.save();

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

    const tarea = await Tarea.findByIdAndDelete(req.params.id);

    if (!tarea) {
      return res.status(404).json({
        message: 'Tarea no encontrada',
      });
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
