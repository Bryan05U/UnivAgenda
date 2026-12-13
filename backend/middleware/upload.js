import { fileTypeFromBuffer } from 'file-type';
import multer from 'multer';

const almacenamiento = multer.memoryStorage();

const filtroImagenes = (req, file, callback) => {
  const tiposPermitidos = [
    'image/jpeg',
    'image/png',
    'image/webp',
  ];

  if (!tiposPermitidos.includes(file.mimetype)) {
    return callback(
      new Error('Solo se permiten imágenes JPG, PNG o WebP')
    );
  }

  callback(null, true);
};

const upload = multer({
  storage: almacenamiento,
  fileFilter: filtroImagenes,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

export const validarImagenReal = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      message: 'Debes seleccionar una imagen',
    });
  }

  try {
    const tipoArchivo = await fileTypeFromBuffer(req.file.buffer);

    const tiposPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (
      !tipoArchivo ||
      !tiposPermitidos.includes(tipoArchivo.mime)
    ) {
      return res.status(400).json({
        message: 'El contenido del archivo no es una imagen válida',
      });
    }

    next();
  } catch (error) {
    console.error('Error al validar imagen:', error.message);

    res.status(400).json({
      message: 'No se pudo validar la imagen',
    });
  }
};

export default upload;
