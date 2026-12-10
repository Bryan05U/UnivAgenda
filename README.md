# UnivAgenda

<p align="center">
  <img width="300" height="300" alt="Logo App" src="https://github.com/user-attachments/assets/cb76e987-45de-4439-a368-d294538451d7" />
</p>

**Aplicación móvil de organización universitaria**

UnivAgenda es una aplicación móvil desarrollada para ayudar a estudiantes universitarios a organizar sus actividades académicas, administrar sus tareas, consultar eventos y mantener ordenadas sus asignaturas.

## 📋 1. Características principales

- **Inicio:** resumen de la actividad académica.
- **Tareas:** registro, consulta, actualización y eliminación de tareas, con posibilidad de adjuntar imágenes.
- **Calendario:** organización y consulta de eventos y fechas importantes.
- **Asignaturas:** registro, búsqueda, edición y eliminación de asignaturas, con información de docentes, días y horarios.
- **Login y Registro:** pantallas de acceso y registro de demostración.
- **Perfil:** sección de información y opciones de usuario.
- **Almacenamiento en la nube:** persistencia de información mediante MongoDB Atlas.
- **Gestión de imágenes:** almacenamiento de imágenes mediante Cloudinary.

> La autenticación de Login y Registro corresponde a una implementación de demostración. Actualmente no se crean cuentas ni se verifica la identidad de los usuarios.

## 💻 2. Tecnologías utilizadas

**Aplicación móvil**
- React Native
- Expo SDK 58
- Expo Router
- TypeScript
- Expo Go

**Backend y almacenamiento**
- Node.js
- Express
- MongoDB Atlas
- Mongoose
- Cloudinary
- Multer

**Herramientas de desarrollo y diseño**
- Git y GitHub
- Figma
- Canva

## 🎨 3. Diseño e identidad visual

El diseño de UnivAgenda se desarrolló considerando una identidad visual propia, con una paleta de colores basada principalmente en tonos azules y fondos claros.

La tipografía utilizada es Fredoka y el logotipo corresponde al diseño original del proyecto.

-> [**Diseño en Figma**](https://www.figma.com/design/Izjp1hq621p5XGNyg5on8z/UnivAgenda---Avance-1?node-id=0-1&t=CHXfo2ELGOPaYYC3-1)

-> [**Logotipos en Canva**](https://canva.link/8xuoyvbya5c870f)

## 📝 4. Requisitos

- **Para ejecutar el proyecto:** Node.js, npm y Expo Go (opcional, para probar en un dispositivo).
- **Para instalar la APK:** dispositivo Android y conexión a Internet.
- **Para administrar el backend:** cuentas de MongoDB Atlas y Cloudinary.

## 🔽 5. Instalación del repositorio

Clonar el repositorio:

```bash
git clone https://github.com/Bryan05U/UnivAgenda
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

## ✅ 8. Validaciones y pruebas

Durante el desarrollo se realizaron pruebas funcionales de navegación, formularios, gestión de tareas, calendario, asignaturas, eventos y conexión con el backend.

Se realizaron comprobaciones mediante:

- `npx tsc --noEmit`
- `npx expo install --check`
- `npx expo doctor`

**Validación de dependencias:** npx expo install --check confirmó que las dependencias del proyecto se encuentran actualizadas y son compatibles con la versión de Expo utilizada. La verificación completa de Expo Doctor quedó pendiente debido a un problema de conexión con sus servicios.

También se comprobó el funcionamiento del backend desplegado, la conexión con MongoDB Atlas y las operaciones desde la aplicación móvil.

## 💡 9. Uso de inteligencia artificial

ChatGPT se utilizó como herramienta de apoyo para resolver dudas técnicas, revisar código, corregir errores y mejorar la experiencia de usuario.

Las propuestas fueron revisadas y probadas antes de incorporarse al proyecto.

El detalle del proceso se encuentra en:

`docs/bitacora.md`

## 📑 10. Progreso

- **Avance App Móvil 1:** 22 de noviembre (18:00 hrs) (TERMINADO).
- **Avance App Móvil 2:** 9 de diciembre (11:30 hrs) (TERMINADO).
- **Proyecto App Móvil:** 14 de diciembre (14:15 hrs).

## 📲 11. Instalación de la APK

UnivAgenda cuenta con una versión compilada para dispositivos Android en formato APK, generada mediante Expo Application Services (EAS Build).

### Descargar la aplicación
Para descargar la última versión de UnivAgenda, ingresa al siguiente enlace:

-> [**Descargar UnivAgenda para Android (APK)**](https://expo.dev/accounts/bryan05u/projects/UnivAgenda/builds/aafbe57f-816f-49d5-ae9a-97c7fe956d83)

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
- **Versión:** 1.0.0.
- **Herramienta de compilación:** Expo EAS Build.
- **Perfil:** preview.
- **Fecha de compilación:** 9 de diciembre de 2026.

**Nota:** La aplicación requiere conexión a Internet para comunicarse con el backend desplegado en Render y acceder a los datos almacenados en MongoDB Atlas. Si Android bloquea la instalación, verifica que tengas habilitada la opción «Permitir instalar aplicaciones desconocidas» para la aplicación desde la que abriste el archivo APK. No es necesario desactivar Google Play Protect.

## © 12. Autoría

Proyecto académico desarrollado como aplicación móvil de organización universitaria.