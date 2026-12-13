
import 'dotenv/config';
import mongoose from 'mongoose';

try {
  await mongoose.connect(process.env.MONGODB_URI);

  const collection = mongoose.connection.db.collection('asignaturas');

  console.log('Eliminando índice antiguo code_1...');
  await collection.dropIndex('code_1');

  console.log('Creando índice compuesto...');
  await collection.createIndex(
    { userId: 1, code: 1 },
    { unique: true }
  );

  console.log('\nÍndices actualizados:');
  console.log(await collection.indexes());

  console.log('\nOperación completada correctamente.');
} catch (error) {
  console.error('Error:', error.message);
} finally {
  await mongoose.disconnect();
}
