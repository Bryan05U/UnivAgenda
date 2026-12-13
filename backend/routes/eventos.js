import express from 'express';
import mongoose from 'mongoose';
import verificarToken from '../middleware/auth.js';
import Evento from '../models/evento.js';

const router = express.Router();

router.use(verificarToken);

const camposPermitidos = [
  'title',
  'subject',
  'date',
  'time',
  'status',
];

const validarCampos = (body) => {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    return 'Los datos enviados no son válidos';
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

// GET: obtener todos los eventos del usuario.
router.get('/', async (req, res) => {
  try {
    const eventos = await Evento.find({
      userId: req.user.id,
    }).sort({
      date: 1,
      time: 1,
    });

    res.json(eventos);
  } catch (error) {
    console.error('Error al consultar eventos:', error.message);

    res.status(500).json({
      message: 'No se pudieron obtener los eventos',
    });
  }
});

// GET: obtener un evento por ID.
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'El ID del evento no es válido',
      });
    }

    const evento = await Evento.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!evento) {
      return res.status(404).json({
        message: 'Evento no encontrado',
      });
    }

    res.json(evento);
  } catch (error) {
    console.error('Error al consultar evento:', error.message);

    res.status(500).json({
      message: 'No se pudo obtener el evento',
    });
  }
});

// POST: crear un evento.
router.post('/', async (req, res) => {
  try {
    const errorCampos = validarCampos(req.body);

    if (errorCampos) {
      return res.status(400).json({
        message: errorCampos,
      });
    }

    const evento = await Evento.create({
      ...req.body,
      userId: req.user.id,
    });

    res.status(201).json({
      message: 'Evento creado correctamente',
      evento,
    });
  } catch (error) {
    if (
      error.name === 'ValidationError' ||
      error.name === 'CastError'
    ) {
      return res.status(400).json({
        message: 'Los datos del evento no son válidos',
        errors: error.errors
          ? Object.values(error.errors).map((item) => item.message)
          : [error.message],
      });
    }

    console.error('Error al crear evento:', error.message);

    res.status(500).json({
      message: 'No se pudo crear el evento',
    });
  }
});

// PUT: actualizar un evento del usuario.
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'El ID del evento no es válido',
      });
    }

    const errorCampos = validarCampos(req.body);

    if (errorCampos) {
      return res.status(400).json({
        message: errorCampos,
      });
    }

    const evento = await Evento.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!evento) {
      return res.status(404).json({
        message: 'Evento no encontrado',
      });
    }

    Object.assign(evento, req.body);

    await evento.save();

    res.json({
      message: 'Evento actualizado correctamente',
      evento,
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

    console.error('Error al actualizar evento:', error.message);

    res.status(500).json({
      message: 'No se pudo actualizar el evento',
    });
  }
});

// DELETE: eliminar un evento del usuario.
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'El ID del evento no es válido',
      });
    }

    const evento = await Evento.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!evento) {
      return res.status(404).json({
        message: 'Evento no encontrado',
      });
    }

    res.json({
      message: 'Evento eliminado correctamente',
    });
  } catch (error) {
    console.error('Error al eliminar evento:', error.message);

    res.status(500).json({
      message: 'No se pudo eliminar el evento',
    });
  }
});

export default router;
