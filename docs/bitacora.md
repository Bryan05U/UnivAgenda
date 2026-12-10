# Bitácora de Integración y Datos – UnivAgenda

## 1. Información del proyecto

- **Nombre:** UnivAgenda
- **Tipo:** Aplicación móvil de organización universitaria.
- **Tecnologías:** React Native, Expo SDK 58, Expo Router y TypeScript.
- **Backend:** Node.js y Express.
- **Base de datos:** MongoDB Atlas mediante Mongoose.
- **Almacenamiento de imágenes:** Cloudinary.
- **Despliegue del backend:** Render.
- **Diseño:** Figma.
- **Fecha de registro inicial:** 22 de noviembre de 2026.
- **Actualización:** 9 de diciembre de 2026.

## 2. Enlaces del proyecto

- **Repositorio de la aplicación móvil:** https://github.com/Bryan05U/UnivAgenda
- **Código fuente del backend:** https://github.com/Bryan05U/UnivAgenda/tree/main/backend
- **API desplegada en Render:** https://univagenda-backend.onrender.com/

## 3. Arquitectura de integración

UnivAgenda utiliza una arquitectura cliente-servidor. La aplicación móvil realiza solicitudes HTTP a una API REST desarrollada con Node.js y Express. El backend procesa las solicitudes, aplica las validaciones correspondientes mediante Mongoose y almacena la información en MongoDB Atlas.

Se eligió MongoDB Atlas con una API propia porque permite centralizar las operaciones y validaciones en el backend, evitando conectar directamente la aplicación móvil con la base de datos.

### 3.1. Recorrido de los datos

```text
[Aplicación móvil UnivAgenda]
          |
          v
[Servicios HTTP de la aplicación]
          |
          v
[API REST - Node.js y Express]
          |
          v
[Modelos y validaciones - Mongoose]
          |
          v
[MongoDB Atlas]
```

### 3.2. Recorrido de las imágenes

```text
[Aplicación móvil]
          |
          v
[Expo Image Picker]
          |
          v
[Backend - Multer]
          |
          v
[Cloudinary]
          |
          v
[URL de imagen guardada en el documento de tarea en MongoDB]
```

## 4. Modelo de datos

La base de datos UnivAgenda utiliza MongoDB Atlas y cuenta con tres colecciones principales: asignaturas, tareas y eventos.

### 4.1. Colección: asignaturas

Ejemplo representativo de un documento:

```json
{
  "_id": "ID_GENERADO_POR_MONGODB",
  "name": "Biología",
  "code": "BIO101",
  "teacher": "Nombre del docente",
  "day": "Lunes",
  "time": "10:00",
  "room": "Sala 12"
}
```

### 4.2. Colección: tareas

Ejemplo representativo de un documento:

```json
{
  "_id": "ID_GENERADO_POR_MONGODB",
  "title": "Informe de Biología",
  "subject": "Biología",
  "details": "Preparar el informe de la unidad",
  "dueDate": "2026-12-10T00:00:00.000Z",
  "dueTime": "10:00",
  "completed": false,
  "imageUrl": "https://res.cloudinary.com/..."
}
```

### 4.3. Colección: eventos

Ejemplo representativo de un documento:

```json
{
  "_id": "ID_GENERADO_POR_MONGODB",
  "title": "Evaluación de Biología",
  "subject": "Biología",
  "date": "2026-12-12T00:00:00.000Z",
  "time": "10:00",
  "status": "Pendiente"
}
```

### 4.4. Organización de la información

Los registros se almacenan como documentos independientes en sus respectivas colecciones.

No se utilizan documentos embebidos ni referencias mediante ObjectId para relacionar las asignaturas con las tareas o eventos. El campo `subject` almacena el nombre de la asignatura como texto.

Las imágenes de las tareas no se almacenan directamente en MongoDB. Se suben a Cloudinary y en el documento se conserva su URL mediante el campo `imageUrl`.

MongoDB genera automáticamente el identificador `_id` de cada documento.

## 5. Seguridad y validaciones

La aplicación y el backend utilizan variables de entorno para evitar escribir direcciones y credenciales sensibles directamente en el código.

### 5.1. Variables de entorno

**Aplicación móvil:**

- `EXPO_PUBLIC_API_URL`

**Backend:**

- `PORT`
- `MONGODB_URI`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Los archivos `.env` están excluidos del repositorio mediante `.gitignore`. Se dispone de un archivo `.env.example` con los nombres de las variables necesarias, sin incluir credenciales reales.

Las variables del backend se configuran en Render.

### 5.2. Validaciones

Se utilizan esquemas Mongoose para validar los documentos antes de almacenarlos.

Entre las validaciones implementadas se encuentran:

- Campos obligatorios.
- Restricciones de longitud de texto.
- Validación de formatos de hora.
- Validación de estados permitidos para los eventos.
- Restricción de códigos de asignatura duplicados.
- Validación de identificadores al consultar o modificar registros.

Además, el backend contempla el manejo de errores de validación y solicitudes incorrectas.

## 6. Funcionalidad nativa: selección de imágenes

Se integró Expo Image Picker para permitir que el usuario seleccione imágenes desde su dispositivo y las incorpore a las tareas de UnivAgenda.

### 6.1. Caso de uso

Al crear o editar una tarea, el usuario puede seleccionar una imagen para acompañar la información de la actividad.

La imagen seleccionada se envía al backend mediante Multer y posteriormente se almacena en Cloudinary. La URL resultante se guarda en MongoDB Atlas.

### 6.2. Permisos

La aplicación utiliza el selector de imágenes del sistema operativo.

- **Android:** se abre el selector del sistema, sin solicitar acceso general a toda la galería.
- **iOS:** se solicita el permiso correspondiente mediante Expo Image Picker. Si el usuario lo rechaza, la aplicación informa que no puede acceder a las imágenes.

La integración permite seleccionar imágenes sin almacenar los archivos directamente en la base de datos.

## 7. Objetivo de utilizar IA

Se utilizó ChatGPT como herramienta de apoyo durante el desarrollo de UnivAgenda para resolver dudas técnicas, proponer soluciones, corregir errores y mejorar la experiencia de usuario.

La IA se utilizó como asistente y no como sustituto del criterio del desarrollador. Las propuestas fueron revisadas e implementadas progresivamente, comprobando su funcionamiento en Expo Go y en el backend.

## 8. Actividades en las que se utilizó IA

| Actividad | Apoyo recibido |
|---|---|
| Identidad visual | Orientación sobre colores, tipografía, contraste y consistencia visual. |
| Diseño de interfaces | Recomendaciones para organizar títulos, subtítulos, tarjetas, botones y componentes. |
| Navegación | Apoyo en la configuración de Expo Router y navegación entre pantallas. |
| Login y Registro | Orientación para implementar formularios e interacciones de demostración. |
| Gestión de tareas | Apoyo para crear, consultar, actualizar, completar, buscar y eliminar tareas. |
| Calendario | Apoyo para organizar eventos, fechas, estados y eliminación. |
| Asignaturas | Apoyo para registrar, visualizar, buscar, editar y eliminar asignaturas. |
| Persistencia inicial | Implementación de AsyncStorage para conservar información localmente. |
| Backend | Orientación para desarrollar una API REST utilizando Node.js y Express. |
| MongoDB Atlas | Apoyo en la configuración de la conexión y almacenamiento de datos. |
| Modelos de datos | Revisión de esquemas Mongoose, campos obligatorios, tipos, validaciones e índices. |
| Operaciones CRUD | Implementación y revisión de operaciones de consulta, creación, actualización y eliminación. |
| Servicios de la aplicación | Separación de las peticiones HTTP respecto de las pantallas móviles. |
| Gestión de imágenes | Integración de Cloudinary y Multer para subir y eliminar imágenes. |
| Funcionalidad nativa | Integración de selección de imágenes mediante Expo Image Picker. |
| Estados de interfaz | Revisión de estados de carga, error, vacío y validaciones de formularios. |
| Seguridad y configuración | Revisión de variables de entorno, archivos `.env`, `.gitignore` y validaciones del servidor. |
| Despliegue | Orientación para publicar el backend en Render y conectarlo con MongoDB Atlas. |
| Corrección técnica | Diagnóstico de errores de TypeScript, JavaScript y configuración del proyecto. |

## 9. Ejemplos de instrucciones utilizadas

Los siguientes ejemplos resumen las solicitudes realizadas durante el desarrollo:

**Avance N.º 1:**

- "Ayúdame a desarrollar las pantallas de UnivAgenda utilizando React Native y Expo."
- "Necesito que los títulos y subtítulos mantengan la misma posición y estilo en las diferentes pantallas."
- "Quiero implementar la opción de eliminar tareas."
- "Necesito que los datos se mantengan guardados al cerrar y volver a abrir la aplicación."
- "Conecta el resumen de Inicio con las tareas y eventos del calendario."
- "Revisa el error de TypeScript y proporciona el código completo corregido."

**Avance N.º 2:**

- "Ayúdame a conectar la aplicación móvil con un backend utilizando MongoDB Atlas."
- "Revisa los modelos Mongoose y comprueba que tengan validaciones para los campos."
- "Necesito implementar las operaciones para crear, consultar, actualizar y eliminar registros."
- "Revisa los estados de carga, error y vacío de las pantallas."
- "Ayúdame a integrar la selección y almacenamiento de imágenes mediante Cloudinary."
- "Revisa la configuración de las variables de entorno para proteger las credenciales."
- "Ayúdame a desplegar el backend en Render y conectarlo con la aplicación móvil."

## 10. Resultados aceptados

Se aceptaron e implementaron propuestas que ayudaron a:

- Mantener una identidad visual coherente.
- Mejorar la navegación entre las pantallas.
- Implementar operaciones de creación, consulta y eliminación de registros.
- Incorporar estados de tareas y eventos.
- Guardar información inicialmente mediante AsyncStorage.
- Actualizar los indicadores de Inicio al regresar a la pantalla.
- Desarrollar un backend con Express.
- Conectar el backend con MongoDB Atlas.
- Implementar tres colecciones principales: tareas, asignaturas y eventos.
- Incorporar validaciones mediante esquemas Mongoose.
- Separar las peticiones HTTP de las pantallas de la aplicación.
- Integrar Cloudinary para almacenar imágenes.
- Incorporar la selección de imágenes mediante Expo Image Picker.
- Desplegar el backend en Render.
- Conectar la aplicación móvil con el backend desplegado mediante HTTPS.

## 11. Resultados rechazados o modificados

Las propuestas de IA no se incorporaron automáticamente. Algunas fueron modificadas según las necesidades del proyecto:

- Se solicitó mantener el logotipo original diseñado por el desarrollador en Canva, en lugar de sustituirlo por uno generado.
- Se ajustaron tamaños, posiciones y tipografías para mantener consistencia con el diseño de Figma.
- Se solicitó incorporar la eliminación de tareas y eventos cuando las primeras versiones no contemplaban esa opción.
- Se corrigieron propuestas de código cuando no respetaban la estructura existente o provocaban errores.
- Se modificó el manejo de permisos de la galería para adaptarlo al selector de imágenes del sistema operativo, evitando bloquear la selección en Android.
- Se corrigió el manejo de errores HTTP de la ruta de eventos para diferenciar errores de validación de errores internos del servidor.
- Se mantuvo Login y Registro como pantallas demostrativas, ya que la rúbrica no exige implementar autenticación de usuarios.
- Se decidió conservar el control del desarrollo mediante pruebas y validaciones progresivas.

## 12. Validación y pruebas

Las soluciones implementadas fueron comprobadas durante el desarrollo.

**Pruebas de la aplicación móvil:**

- Navegación entre Inicio, Tareas, Calendario y Asignaturas.
- Acceso a Login, Registro y Perfil.
- Creación, actualización, finalización y eliminación de tareas.
- Creación, actualización y eliminación de eventos.
- Creación, edición y eliminación de asignaturas.
- Búsqueda y filtros de registros, incluyendo pruebas sin coincidencias.
- Actualización de la información al regresar a las pantallas.
- Selección y visualización de imágenes.
- Pruebas de estados de carga, error y vacío.
- Persistencia y consulta de información mediante el backend.

**Pruebas técnicas:**

- Ejecución de `npx tsc --noEmit`, sin errores.
- Ejecución de `npx expo install --check`, con dependencias actualizadas.
- Ejecución de `npx expo doctor`. La verificación completa no pudo finalizar debido a un problema de conexión TLS con los servicios de Expo.
- Comprobación de la sintaxis del backend mediante `node --check`.
- Verificación de la conexión entre el backend y MongoDB Atlas.
- Pruebas de las rutas de la API.
- Comprobación de la configuración de las variables de entorno.
- Pruebas del backend desplegado en Render.
- Verificación de la conexión de la aplicación móvil con el backend remoto.
- Prueba de creación de registros desde el dispositivo móvil utilizando el backend desplegado.

**Despliegue:**

Se desplegó el backend en Render y se comprobó que pudiera conectarse correctamente con MongoDB Atlas. Inicialmente fue necesario autorizar las conexiones de red en MongoDB Atlas para permitir el acceso desde Render.

Posteriormente, se actualizó la variable `EXPO_PUBLIC_API_URL` para utilizar la dirección pública del backend.

La aplicación pudo consultar y crear registros correctamente utilizando el servicio desplegado.

## 13. Compilación de la aplicación Android

Se realizó la configuración y compilación de UnivAgenda para generar una aplicación instalable en dispositivos Android, utilizando Expo Application Services (EAS Build).

### 13.1. Configuración de compilación

Se configuraron los siguientes elementos:

- Archivo `app.json`: configuración general de la aplicación, identidad visual e identificador del paquete Android.
- Archivo `eas.json`: configuración de los perfiles de compilación.
- Perfil utilizado: `preview`.
- Tipo de distribución: `internal`.
- Formato generado: APK.
- Identificador del paquete: `com.univagenda.app`.

### 13.2. Configuración de variables de entorno

Se configuró la variable `EXPO_PUBLIC_API_URL` en el entorno `preview` de EAS, utilizando la dirección pública del backend desplegado en Render.

Esta configuración permite que la aplicación compilada realice solicitudes al backend remoto.

### 13.3. Proceso de compilación

La compilación se realizó mediante el siguiente comando:

```bash
npx eas-cli build --platform android --profile preview
```

EAS Build completó el proceso correctamente y generó el archivo APK.

**Datos de la compilación:**

- Plataforma: Android.
- Perfil: `preview`.
- Versión: 1.0.0 (1).
- Formato: APK.
- SDK de Expo: 58.0.0.
- Fecha: 9 de diciembre de 2026.
- Estado: Succeeded.
- Commit asociado: `4bdfeb5`.

**Enlace de la compilación:**

https://expo.dev/accounts/bryan05u/projects/UnivAgenda/builds/aafbe57f-816f-49d5-ae9a-97c7fe956d83

### 13.4. Pruebas de la APK instalada

Una vez finalizada la compilación, se instaló la aplicación en un dispositivo Android y se realizaron pruebas funcionales.

Se comprobó:

- Apertura y navegación de la aplicación.
- Consulta y registro de tareas.
- Funcionamiento de las asignaturas y el calendario.
- Conexión con el backend desplegado en Render.
- Persistencia de información mediante MongoDB Atlas.
- Selección, subida y visualización de imágenes mediante Cloudinary.

Las pruebas finalizaron satisfactoriamente y la aplicación funcionó correctamente en el dispositivo.

## 14. Uso responsable de IA

Durante el proyecto se consideraron los siguientes criterios:

1. Revisar las respuestas antes de implementar cambios.
2. Comprobar el funcionamiento del código en el entorno de desarrollo.
3. No incorporar información inventada como si fuera parte del proyecto.
4. Mantener las decisiones de diseño y desarrollo bajo control del estudiante.
5. Utilizar la IA como herramienta de apoyo para aprender y resolver problemas.
6. Corregir y adaptar las propuestas cuando no se ajustaban a los requisitos.
7. Verificar las configuraciones de seguridad y evitar compartir credenciales en las conversaciones.
8. Comprobar las funcionalidades implementadas antes de considerarlas terminadas.

## 15. Evidencias

Las siguientes capturas documentan el desarrollo y las pruebas realizadas. Se incluyen imágenes de ambos avances cuando corresponden.

### 15.1. Evidencias del primer avance

<img src="img/avance-1/npx expo doctor.png" alt="Ejecutar npx expo doctor" width="500"> <img src="img/avance-1/Splash Screen.jpg" alt="Splash Screen" width="150"> <img src="img/avance-1/Login.jpg" alt="Página de Login" width="150"> <img src="img/avance-1/Registro.jpg" alt="Página de Registro" width="150"> <img src="img/avance-1/Inicio.jpg" alt="Página de Inicio" width="150"> <img src="img/avance-1/Tareas.jpg" alt="Página de Tareas" width="150"> <img src="img/avance-1/Calendario.jpg" alt="Página de Calendario" width="150"> <img src="img/avance-1/Asignaturas.jpg" alt="Página de Asignaturas" width="150"> <img src="img/avance-1/Captura de pantalla (38).png" alt="Ejemplo de prompt utilizado" width="500">

### 15.2. Base de datos MongoDB Atlas

Colección de asignaturas

<img src="img/avance-2/mongodb_asignaturas.png" alt="Colección de asignaturas" width="500">

Colección de tareas

<img src="img/avance-2/mongodb_tareas.png" alt="Colección de tareas" width="500">

Colección de eventos 

<img src="img/avance-2/mongodb_eventos.png" alt="Colección de eventos" width="500">

### 15.3. Backend y API

API desplegada en Render

<img src="img/avance-2/api_render.png" alt="API desplegada en Render" width="500">

Servidor backend

<img src="img/avance-2/servidor_backend.png" alt="Servidor backend" width="500">

### 15.4. Funcionalidad nativa y almacenamiento de imágenes

Selector de imágenes

<img src="img/avance-2/selector_imagenes.jpg" alt="Selector de imágenes" width="150">

Imagen de una tarea

<img src="img/avance-2/imagen_tarea.jpg" alt="Imagen de una tarea" width="150">

Gestión de imágenes en Cloudinary

<img src="img/avance-2/gestion_imagen_cloudinary.png" alt="Gestión de imágenes en Cloudinary" width="500">

### 15.5. Seguridad y configuración

Variables de entorno de Render

<img src="img/avance-2/variables_render.png" alt="Variables de entorno de Render" width="500">

Archivo .gitignore

<img src="img/avance-2/gitignore.png" alt="Archivo gitignore" width="500">

### 15.6. Uso de Inteligencia Artificial

Prompts utilizados

<img src="img/avance-2/implementar_cloudinary.png" alt="Prompt: Implementar Cloudinary" width="500"> <img src="img/avance-2/selector_de_imagenes.png" alt="Prompt: Selector de Imágenes" width="500"> <img src="img/avance-2/conectar_cloudinary_con_backend.png" alt="Prompt: Conectar Cloudinary con Backend" width="500">

Correcciones y validaciones

<img src="img/avance-2/error_de_guardado.png" alt="Error de guardado" width="500"> <img src="img/avance-2/solucion_de_guardado.png" alt="Solución de guardado" width="500"> <img src="img/avance-2/crear_configuracion_cloudinary.png" alt="Crear configuración Cloudinary" width="500">

### 15.7 Evidencias de la APK

Se incluyen evidencias de la compilación e instalación de UnivAgenda en un dispositivo Android.

<img src="img/avance-2/compilacion_exitosa.png" alt="Compilación exitosa" width="500"> <img src="img/avance-2/enlace_instalacion.png" alt="Enlace instalación" width="500"> <img src="img/avance-2/app_instalada.jpg" alt="App instalada" width="150"> <img src="img/avance-2/app_funcionando.jpg" alt="App funcionando" width="150">

## 16. Conclusión

La inteligencia artificial fue utilizada como una herramienta complementaria durante el desarrollo de UnivAgenda. Permitió resolver dudas, mejorar componentes, corregir errores, implementar funcionalidades y avanzar en la integración entre la aplicación móvil y el backend.

Durante el segundo avance, su apoyo fue especialmente útil para desarrollar la API, configurar MongoDB Atlas, integrar Cloudinary, revisar las validaciones de los modelos y desplegar el backend en Render.

Sin embargo, las decisiones finales, la revisión del código, las pruebas y la validación de las funcionalidades fueron responsabilidad del desarrollador.