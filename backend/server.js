import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import { connectDB } from './config/database.js';
import asignaturasRoutes from './routes/asignaturas.js';
import eventosRoutes from './routes/eventos.js';
import tareasRoutes from './routes/tareas.js';
import usuariosRoutes from './routes/usuarios.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Ruta principal
app.get('/', (req, res) => {
  res.json({
    message: 'API de UnivAgenda funcionando correctamente',
    status: 'OK',
  });
});

// Rutas de la API
app.use('/api/tareas', tareasRoutes);
app.use('/api/asignaturas', asignaturasRoutes);
app.use('/api/eventos', eventosRoutes);
app.use('/api/usuarios', usuariosRoutes);

// Iniciar servidor y conectar MongoDB
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Servidor UnivAgenda disponible en el puerto ${PORT}`);
    });
  } catch (error) {
    console.error('No se pudo iniciar el servidor:', error.message);
    process.exit(1);
  }
};

startServer();
