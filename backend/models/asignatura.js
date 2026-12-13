import mongoose from 'mongoose';

const asignaturaSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: [true, 'El nombre de la asignatura es obligatorio'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres'],
      maxlength: [80, 'El nombre no puede superar 80 caracteres'],
    },

    code: {
      type: String,
      required: [true, 'El código de la asignatura es obligatorio'],
      trim: true,
      uppercase: true,
      maxlength: 20,
    },

    teacher: {
      type: String,
      required: [true, 'El docente es obligatorio'],
      trim: true,
      maxlength: 100,
    },

    day: {
      type: String,
      required: [true, 'El día de la asignatura es obligatorio'],
      trim: true,
    },

    time: {
      type: String,
      required: [true, 'La hora de inicio es obligatoria'],
      match: [
        /^([01]\d|2[0-3]):[0-5]\d$/,
        'La hora debe tener formato HH:mm',
      ],
    },

    room: {
      type: String,
      required: [true, 'La sala es obligatoria'],
      trim: true,
      maxlength: 50,
    },
  },
  {
    timestamps: true,
  }
);

asignaturaSchema.index({ name: 1 });

asignaturaSchema.index(
  { userId: 1, code: 1 },
  { unique: true }
);

const Asignatura = mongoose.model('Asignatura', asignaturaSchema);

export default Asignatura;
