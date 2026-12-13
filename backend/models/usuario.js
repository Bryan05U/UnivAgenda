import mongoose from 'mongoose';

const usuarioSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre es obligatorio'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres'],
      maxlength: [80, 'El nombre no puede superar 80 caracteres'],
    },

    email: {
      type: String,
      required: [true, 'El correo electrónico es obligatorio'],
      trim: true,
      lowercase: true,
      maxlength: 120,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Introduce un correo electrónico válido',
      ],
      unique: true,
    },

    password: {
      type: String,
      required: [true, 'La contraseña es obligatoria'],
      select: false,
    },

    avatarUrl: {
      type: String,
      default: null,
    },

    avatarPublicId: {
      type: String,
      default: null,
    },

    expoPushTokens: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Usuario = mongoose.model('Usuario', usuarioSchema);

export default Usuario;
