import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import { connectDB } from './config/database.js';
import tareasRoutes from './routes/tareas.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Ruta principal para comprobar la API
app.get('/', (req, res) => {
  res.json({
    message: 'API de UnivAgenda funcionando correctamente',
    status: 'OK',
  });
});

// Rutas de tareas
app.use('/api/tareas', tareasRoutes);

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
