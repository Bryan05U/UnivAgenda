import multer from 'multer';

const almacenamiento = multer.memoryStorage();

const filtroImagenes = (req, file, callback) => {
  if (!file.mimetype.startsWith('image/')) {
    return callback(new Error('El archivo debe ser una imagen'));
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

export default upload;
