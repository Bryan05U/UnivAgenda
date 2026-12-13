import mongoose from 'mongoose';

const tareaSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: [true, 'El título de la tarea es obligatorio'],
      trim: true,
      minlength: [3, 'El título debe tener al menos 3 caracteres'],
      maxlength: [100, 'El título no puede superar los 100 caracteres'],
    },

    subject: {
      type: String,
      required: [true, 'La asignatura es obligatoria'],
      trim: true,
      maxlength: 80,
    },

    details: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },

    dueDate: {
      type: Date,
      required: [true, 'La fecha de entrega es obligatoria'],
    },

    dueTime: {
      type: String,
      required: [true, 'La hora de entrega es obligatoria'],
      match: [
        /^([01]\d|2[0-3]):[0-5]\d$/,
        'La hora debe tener formato HH:mm',
      ],
    },

    priority: {
      type: String,
      enum: {
        values: ['baja', 'media', 'alta'],
        message: 'La prioridad debe ser baja, media o alta',
      },
      default: 'media',
    },

    completed: {
      type: Boolean,
      default: false,
    },

    imageUrl: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Índices para filtrar y ordenar tareas
tareaSchema.index({ dueDate: 1 });
tareaSchema.index({ completed: 1, dueDate: 1 });
tareaSchema.index({ priority: 1 });

const Tarea = mongoose.model('Tarea', tareaSchema);

export default Tarea;
