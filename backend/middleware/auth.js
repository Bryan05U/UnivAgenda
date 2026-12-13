import jwt from 'jsonwebtoken';

const verificarToken = (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Debes iniciar sesión para acceder a este recurso.',
      });
    }

    const token = authorization.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        message: 'Token de autenticación no proporcionado.',
      });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      console.error('JWT_SECRET no está configurado.');
      return res.status(500).json({
        message: 'Error de configuración del servidor.',
      });
    }

    const decoded = jwt.verify(token, secret);

    if (!decoded.id) {
      return res.status(401).json({
        message: 'El token no contiene un usuario válido.',
      });
    }

    req.user = {
      id: decoded.id,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      message: 'La sesión no es válida o ha expirado. Inicia sesión nuevamente.',
    });
  }
};

export default verificarToken;
