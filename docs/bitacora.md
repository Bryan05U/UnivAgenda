# Bitácora de uso de Inteligencia Artificial – UnivAgenda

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
- **Actualización:** 7 de diciembre de 2026.

## 2. Objetivo de utilizar IA

Se utilizó ChatGPT como herramienta de apoyo durante el desarrollo de UnivAgenda para resolver dudas técnicas, proponer soluciones, corregir errores y mejorar la experiencia de usuario.

La IA se utilizó como asistente y no como sustituto del criterio del desarrollador. Las propuestas fueron revisadas e implementadas progresivamente, comprobando su funcionamiento en Expo Go y en el backend.

## 3. Actividades en las que se utilizó IA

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

## 4. Ejemplos de instrucciones utilizadas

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

## 5. Resultados aceptados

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

## 6. Resultados rechazados o modificados

Las propuestas de IA no se incorporaron automáticamente. Algunas fueron modificadas según las necesidades del proyecto:

- Se solicitó mantener el logotipo original diseñado por el desarrollador en Canva, en lugar de sustituirlo por uno generado.
- Se ajustaron tamaños, posiciones y tipografías para mantener consistencia con el diseño de Figma.
- Se solicitó incorporar la eliminación de tareas y eventos cuando las primeras versiones no contemplaban esa opción.
- Se corrigieron propuestas de código cuando no respetaban la estructura existente o provocaban errores.
- Se modificó el manejo de permisos de la galería para adaptarlo al selector de imágenes del sistema operativo, evitando bloquear la selección en Android.
- Se corrigió el manejo de errores HTTP de la ruta de eventos para diferenciar errores de validación de errores internos del servidor.
- Se mantuvo Login y Registro como pantallas demostrativas, ya que la rúbrica no exige implementar autenticación de usuarios.
- Se decidió conservar el control del desarrollo mediante pruebas y validaciones progresivas.

## 7. Validación y pruebas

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
- Ejecución de `npx expo-doctor`, con 20/20 verificaciones aprobadas.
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

## 8. Uso responsable de IA

Durante el proyecto se consideraron los siguientes criterios:

1. Revisar las respuestas antes de implementar cambios.
2. Comprobar el funcionamiento del código en el entorno de desarrollo.
3. No incorporar información inventada como si fuera parte del proyecto.
4. Mantener las decisiones de diseño y desarrollo bajo control del estudiante.
5. Utilizar la IA como herramienta de apoyo para aprender y resolver problemas.
6. Corregir y adaptar las propuestas cuando no se ajustaban a los requisitos.
7. Verificar las configuraciones de seguridad y evitar compartir credenciales en las conversaciones.
8. Comprobar las funcionalidades implementadas antes de considerarlas terminadas.

## 9. Evidencias

Se deben incorporar capturas de pantalla que demuestren el proceso de desarrollo:

- Capturas de las conversaciones de apoyo con IA.
- Capturas de las pantallas implementadas.
- Capturas de pruebas funcionales.
- Capturas de correcciones de errores.
- Capturas de los modelos y colecciones de MongoDB Atlas.
- Capturas de la configuración de Cloudinary.
- Capturas del despliegue exitoso del backend en Render.
- Capturas de la aplicación móvil funcionando con el backend remoto.

**Importante:** las capturas deben corresponder a evidencias reales del desarrollo. No se deben inventar resultados ni presentar imágenes ilustrativas como pruebas. Las capturas de configuración no deben mostrar contraseñas ni credenciales.

## 10. Conclusión

La inteligencia artificial fue utilizada como una herramienta complementaria durante el desarrollo de UnivAgenda. Permitió resolver dudas, mejorar componentes, corregir errores, implementar funcionalidades y avanzar en la integración entre la aplicación móvil y el backend.

Durante el segundo avance, su apoyo fue especialmente útil para desarrollar la API, configurar MongoDB Atlas, integrar Cloudinary, revisar las validaciones de los modelos y desplegar el backend en Render.

Sin embargo, las decisiones finales, la revisión del código, las pruebas y la validación de las funcionalidades fueron responsabilidad del desarrollador.