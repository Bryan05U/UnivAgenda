# UnivAgenda

<p align="center">
  <img width="300" height="300" alt="Logo App" src="https://github.com/user-attachments/assets/cb76e987-45de-4439-a368-d294538451d7" />
</p>

**Aplicación móvil de organización universitaria**

UnivAgenda es una aplicación móvil desarrollada para ayudar a estudiantes universitarios a organizar sus actividades académicas, administrar sus tareas, consultar eventos y mantener ordenadas sus asignaturas.

**Versión actual: 1.0.1**

## 📋 1. Características principales

- **Inicio:** resumen de la actividad académica.
- **Tareas:** registro, consulta, actualización y eliminación de tareas, con posibilidad de adjuntar imágenes.
- **Calendario:** organización y consulta de eventos y fechas importantes.
- **Asignaturas:** registro, búsqueda, edición y eliminación de asignaturas, con información de docentes, días y horarios.
- **Login y Registro:** autenticación y gestión de acceso de usuarios.
- **Perfil:** información del usuario, fotografía de perfil y configuración de notificaciones.
- **Notificaciones locales:** recordatorios automáticos de tareas y eventos académicos, programados con 24 horas y 1 hora de anticipación.
- **Almacenamiento en la nube:** persistencia de información mediante MongoDB Atlas.
- **Gestión de imágenes:** almacenamiento de imágenes mediante Cloudinary.

## 💻 2. Tecnologías utilizadas

**Aplicación móvil**
- React Native
- Expo SDK 58
- Expo Router
- TypeScript
- Expo Notifications
- Expo Image Picker
- React Native DateTimePicker

**Backend y almacenamiento**
- Node.js
- Express
- MongoDB Atlas
- Mongoose
- Cloudinary
- Multer

**Herramientas de desarrollo y diseño**
- Git y GitHub
- Expo Application Services (EAS)
- Figma
- Canva

## 🎨 3. Diseño e identidad visual

El diseño de UnivAgenda se desarrolló considerando una identidad visual propia, con una paleta de colores basada principalmente en tonos azules y fondos claros.

La tipografía utilizada es Fredoka y el logotipo corresponde al diseño original del proyecto.

- [**Diseño en Figma**](https://www.figma.com/design/Izjp1hq621p5XGNyg5on8z/UnivAgenda---Avance-1?node-id=0-1&t=CHXfo2ELGOPaYYC3-1)
- [**Logotipos en Canva**](https://canva.link/8xuoyvbya5c870f)

## 📝 4. Requisitos

- **Para ejecutar el proyecto:** Node.js y npm.
- **Para probar en un dispositivo:** Expo Go o una compilación de desarrollo compatible.
- **Para instalar la APK:** dispositivo Android y conexión a Internet.
- **Para administrar el backend:** cuentas de MongoDB Atlas y Cloudinary.

## 🔽 5. Instalación del repositorio

Clonar el repositorio:

```bash
git clone https://github.com/Bryan05U/UnivAgenda.git
```

Entrar en la carpeta del proyecto:

```bash
cd UnivAgenda
```

Instalar las dependencias de la aplicación móvil:

```bash
npm install
```

### Configuración de variables de entorno

En la carpeta raíz del proyecto, crear un archivo `.env` con la siguiente variable:

```env
EXPO_PUBLIC_API_URL=https://univagenda-backend.onrender.com
```

Esta variable indica la dirección del backend al que se conecta la aplicación móvil.

Para ejecutar el backend localmente, crear el archivo `backend/.env`:

```env
PORT=3000
MONGODB_URI=tu_uri_de_mongodb

CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=tu_api_key
CLOUDINARY_API_SECRET=tu_api_secret
```

Reemplazar los valores de ejemplo por las credenciales correspondientes.

> Los archivos `.env` contienen información sensible y no deben subirse al repositorio. El archivo `backend/.env.example` proporciona una referencia de las variables necesarias.

## ⚙️ 6. Ejecución

### Aplicación móvil

Desde la carpeta raíz del proyecto:

```bash
npx expo start
```

Para ejecutar en web:

```bash
npx expo start --web
```

También se puede escanear el código QR desde Expo Go para probar la aplicación en un dispositivo móvil.

### Backend local

Abrir una terminal y entrar en la carpeta del backend:

```bash
cd backend
```

Instalar las dependencias:

```bash
npm install
```

Iniciar el servidor:

```bash
npm start
```

El backend estará disponible localmente en:

```text
http://localhost:3000
```

### Backend desplegado

El backend de UnivAgenda se encuentra desplegado en Render:

https://univagenda-backend.onrender.com

La aplicación móvil utiliza esta dirección mediante la variable `EXPO_PUBLIC_API_URL`, por lo que no necesita ejecutar el backend localmente para acceder a los datos.

El backend se conecta a MongoDB Atlas para almacenar la información y utiliza Cloudinary para gestionar las imágenes.

## 🗄️ 7. Base de datos y API

La aplicación utiliza MongoDB Atlas como sistema de almacenamiento, mediante un backend desarrollado con Express y Mongoose.

Se utilizan tres colecciones principales:

- **Tareas:** almacena las tareas académicas, sus fechas, estados, asignaturas e imágenes.
- **Asignaturas:** almacena los datos de las asignaturas, docentes y horarios.
- **Eventos:** almacena los eventos académicos, fechas, horas y estados.

Las peticiones HTTP se encuentran separadas de las pantallas mediante servicios de la aplicación.

Principales rutas de la API:

| Recurso | Endpoint |
|---|---|
| Tareas | `/api/tareas` |
| Asignaturas | `/api/asignaturas` |
| Eventos | `/api/eventos` |

Las credenciales de MongoDB Atlas y Cloudinary se configuran exclusivamente en el backend.

## 🔔 8. Sistema de notificaciones

UnivAgenda incorpora un sistema de notificaciones locales mediante Expo Notifications.

Sus principales funcionalidades son:

- Programación de recordatorios 24 horas antes de una tarea o evento.
- Programación de recordatorios 1 hora antes.
- Actualización de los recordatorios cuando se modifica una fecha u horario.
- Cancelación de notificaciones cuando una tarea o evento se completa o elimina.
- Desactivación de las notificaciones desde el Perfil del usuario.
- Uso de notificaciones locales, sin depender de que el backend esté activo para mostrar los recordatorios ya programados.

Las notificaciones fueron probadas en una compilación Android instalada, verificando su funcionamiento.

## ✅ 9. Validaciones y pruebas

Durante el desarrollo se realizaron pruebas funcionales de:

- Navegación entre las pantallas principales.
- Registro e inicio de sesión.
- Creación, edición y eliminación de tareas.
- Gestión de prioridades y fechas.
- Creación y actualización de eventos del calendario.
- Administración de asignaturas.
- Actualización y eliminación de la fotografía de perfil.
- Sincronización de la fotografía entre Perfil e Inicio.
- Conexión con el backend y MongoDB Atlas.
- Subida de imágenes mediante Cloudinary.
- Activación y desactivación de notificaciones.
- Programación y cancelación de recordatorios.

Comprobaciones técnicas:

```bash
npx tsc --noEmit
npx expo install --check
```

**Validación de dependencias:** `npx expo install --check` confirmó que las dependencias del proyecto se encuentran actualizadas y son compatibles con la versión de Expo utilizada. La verificación completa de Expo Doctor quedó pendiente debido a un problema de conexión con sus servicios.

También se comprobó el funcionamiento del backend desplegado, las operaciones desde la aplicación móvil y las notificaciones en la APK instalada.

## 💡 10. Uso de inteligencia artificial

ChatGPT se utilizó como herramienta de apoyo para resolver dudas técnicas, revisar código, corregir errores y mejorar la experiencia de usuario.

Las propuestas fueron revisadas y probadas antes de incorporarse al proyecto.

El detalle del proceso se encuentra en:

`docs/bitacora.md`

## 📑 11. Progreso

- **Avance App Móvil 1:** 22 de noviembre (18:00 hrs) (TERMINADO).
- **Avance App Móvil 2:** 9 de diciembre (11:30 hrs) (TERMINADO).
- **Proyecto App Móvil:** 15 de diciembre (10:30 hrs). 👈

## 📲 12. Instalación de la APK

UnivAgenda cuenta con una versión compilada para dispositivos Android en formato APK, generada mediante Expo Application Services (EAS Build).

### Descargar la aplicación

Para descargar la versión actualizada de UnivAgenda, ingresa al enlace de la compilación de producción:

**[Descargar UnivAgenda para Android (APK)](https://expo.dev/accounts/bryan05u/projects/UnivAgenda/builds/80b95617-cee0-4fa3-9d6f-4a3925501f6e)**

Una vez ingresado a la página de EAS Build, selecciona la opción Install o Download para obtener el archivo APK.

### Pasos para instalar

- Descargar el archivo APK en un dispositivo Android.
- Abrir el archivo descargado.
- Si el dispositivo lo solicita, permitir la instalación de aplicaciones desde esa fuente.
- Seleccionar Instalar y esperar a que finalice el proceso.
- Una vez instalada, abrir UnivAgenda desde el menú de aplicaciones.

### Información de la compilación

- **Plataforma:** Android.
- **Formato:** APK.
- **Versión:** 1.0.1.
- **Identificador del paquete:** `com.univagenda.app`.
- **Herramienta de compilación:** Expo EAS Build.
- **Perfil:** production.
- **Distribución:** interna.
- **Estado:** instalada y probada en Android.

> La aplicación requiere conexión a Internet para comunicarse con el backend desplegado en Render y acceder a los datos almacenados en MongoDB Atlas. Las notificaciones locales previamente programadas pueden funcionar sin que el backend esté activo. Si Android bloquea la instalación, verifica que tengas habilitada la opción «Permitir instalar aplicaciones desconocidas» para la aplicación desde la que abriste el archivo APK. No es necesario desactivar Google Play Protect.

## © 13. Autoría

Proyecto académico desarrollado como aplicación móvil de organización universitaria.