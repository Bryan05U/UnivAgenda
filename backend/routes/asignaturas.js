import express from 'express';
import mongoose from 'mongoose';
import Asignatura from '../models/asignatura.js';

const router = express.Router();

const camposPermitidos = [
  'name',
  'code',
  'teacher',
  'day',
  'time',
  'room',
];

const validarCampos = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'El cuerpo de la solicitud debe ser un objeto válido';
  }

  const campos = Object.keys(body);

  if (campos.length === 0) {
    return 'Debes enviar al menos un campo';
  }

  const campoNoPermitido = campos.find(
    (campo) => !camposPermitidos.includes(campo)
  );

  if (campoNoPermitido) {
    return `El campo "${campoNoPermitido}" no está permitido`;
  }

  return null;
};

// GET: consultar todas las asignaturas
router.get('/', async (req, res) => {
  try {
    const asignaturas = await Asignatura.find().sort({ name: 1 });
    res.json(asignaturas);
  } catch (error) {
    res.status(500).json({
      message: 'Error al consultar las asignaturas',
    });
  }
});

// GET: consultar una asignatura por ID
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'El identificador no es válido',
      });
    }

    const asignatura = await Asignatura.findById(req.params.id);

    if (!asignatura) {
      return res.status(404).json({
        message: 'Asignatura no encontrada',
      });
    }

    res.json(asignatura);
  } catch (error) {
    res.status(500).json({
      message: 'Error al consultar la asignatura',
    });
  }
});

// POST: registrar una asignatura
router.post('/', async (req, res) => {
  try {
    const errorCampos = validarCampos(req.body);

    if (errorCampos) {
      return res.status(400).json({
        message: errorCampos,
      });
    }

    const asignatura = new Asignatura(req.body);
    const nuevaAsignatura = await asignatura.save();

    res.status(201).json({
      message: 'Asignatura registrada correctamente',
      asignatura: nuevaAsignatura,
    });
  } catch (error) {
    if (
      error.name === 'ValidationError' ||
      error.name === 'CastError'
    ) {
      return res.status(400).json({
        message: 'Los datos de la asignatura no son válidos',
        errors: error.errors
          ? Object.values(error.errors).map((item) => item.message)
          : [error.message],
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Ya existe una asignatura con ese código',
      });
    }

    res.status(500).json({
      message: 'Error al registrar la asignatura',
    });
  }
});

// PUT: actualizar una asignatura
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'El identificador no es válido',
      });
    }

    const errorCampos = validarCampos(req.body);

    if (errorCampos) {
      return res.status(400).json({
        message: errorCampos,
      });
    }

    const asignatura = await Asignatura.findById(req.params.id);

    if (!asignatura) {
      return res.status(404).json({
        message: 'Asignatura no encontrada',
      });
    }

    Object.assign(asignatura, req.body);

    const actualizada = await asignatura.save();

    res.json({
      message: 'Asignatura actualizada correctamente',
      asignatura: actualizada,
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

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Ya existe una asignatura con ese código',
      });
    }

    res.status(500).json({
      message: 'Error al actualizar la asignatura',
    });
  }
});

// DELETE: eliminar una asignatura
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'El identificador no es válido',
      });
    }

    const asignatura = await Asignatura.findByIdAndDelete(req.params.id);

    if (!asignatura) {
      return res.status(404).json({
        message: 'Asignatura no encontrada',
      });
    }

    res.json({
      message: 'Asignatura eliminada correctamente',
    });
  } catch (error) {
    res.status(500).json({
      message: 'Error al eliminar la asignatura',
    });
  }
});

export default router;
