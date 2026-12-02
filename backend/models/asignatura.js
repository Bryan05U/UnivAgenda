import mongoose from 'mongoose';

const asignaturaSchema = new mongoose.Schema(
  {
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
      unique: true,
    },

    professor: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },

    semester: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },

    color: {
      type: String,
      trim: true,
      match: [
        /^#[0-9A-Fa-f]{6}$/,
        'El color debe tener formato hexadecimal',
      ],
      default: '#64748B',
    },
  },
  {
    timestamps: true,
  }
);

asignaturaSchema.index({ name: 1 });

const Asignatura = mongoose.model('Asignatura', asignaturaSchema);

export default Asignatura;
