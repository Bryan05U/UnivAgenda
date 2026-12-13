import mongoose from 'mongoose';

const eventoSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: [true, 'El título del evento es obligatorio'],
      trim: true,
      minlength: [3, 'El título debe tener al menos 3 caracteres'],
      maxlength: [100, 'El título no puede superar los 100 caracteres'],
    },
    subject: {
      type: String,
      required: [true, 'La asignatura es obligatoria'],
      trim: true,
      maxlength: 100,
    },
    date: {
      type: Date,
      required: [true, 'La fecha del evento es obligatoria'],
    },
    time: {
      type: String,
      required: [true, 'La hora es obligatoria'],
      match: [
        /^([01]\d|2[0-3]):[0-5]\d$/,
        'La hora debe tener formato HH:mm',
      ],
    },
    status: {
      type: String,
      enum: {
        values: ['Próxima', 'Pendiente', 'Completada'],
        message: 'El estado del evento no es válido',
      },
      default: 'Pendiente',
    },
  },
  {
    timestamps: true,
  }
);

eventoSchema.index({ date: 1, time: 1 });
eventoSchema.index({ status: 1, date: 1 });

const Evento = mongoose.model('Evento', eventoSchema);

export default Evento;
