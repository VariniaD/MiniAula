# MiniAula

Plataforma web de cursos cortos (mini LMS) desarrollada como proyecto final de **Ingeniería Web II**.

Permite a los **instructores** crear cursos con lecciones de contenido y cuestionarios, publicarlos y monitorear el avance de sus estudiantes; y a los **estudiantes** explorar el catálogo, inscribirse, avanzar lección por lección con **desbloqueo secuencial** y rendir cuestionarios calificados de forma segura en el servidor (sin exponer nunca las respuestas correctas).

---

## Stack tecnológico

| Capa | Tecnologías |
|---|---|
| **Backend (`api/`)** | Node.js (ES Modules), Express 5, Sequelize 6, MySQL 8.4 (`mysql2`), Zod, bcrypt, JSON Web Token (`jsonwebtoken`), Helmet, CORS, `express-rate-limit`, Morgan |
| **Frontend (`web/`)** | React 19 (JavaScript), Vite 6, React Router 7, Axios, Tailwind CSS v4, Lucide React |
| **Infraestructura** | Docker, Docker Compose, Nginx (SPA multi-etapa en `web/Dockerfile`) |

---

## Estructura del monorepo

```text
MiniAula/
├── api/                        # Backend REST API (arquitectura por capas)
│   ├── config/                 # Conexión Sequelize y config de migraciones
│   ├── controllers/            # Controladores HTTP sin lógica de negocio
│   ├── middlewares/            # Auth JWT, roles, validación Zod, rate limit, errores
│   ├── migrations/             # Migraciones de tablas MySQL
│   ├── models/                 # Modelos Sequelize y asociaciones
│   ├── repositories/           # Acceso a datos con Sequelize
│   ├── routes/                 # Definición de rutas bajo /api
│   ├── schemas/                # Esquemas de validación Zod
│   ├── seeds/                  # Script de datos de demostración (demo.js)
│   ├── services/               # Lógica de negocio y reglas RN-01 a RN-08
│   ├── utils/                  # AppError, JWT y bcrypt
│   └── index.js                # Punto de entrada del servidor Express
├── web/                        # Frontend SPA en React + Vite
│   ├── src/
│   │   ├── components/         # Layout, Navbar, ProtectedRoute, RoleRoute
│   │   ├── context/            # AuthContext (sesión persistente en localStorage)
│   │   ├── hooks/              # useAuth y useFetch
│   │   ├── pages/              # Vistas públicas, estudiante e instructor
│   │   └── services/           # Instancia Axios e interceptores (api.js)
│   ├── Dockerfile              # Build multi-etapa (Node 20 + Nginx)
│   ├── nginx.conf              # Configuración SPA con fallback a index.html
│   └── .env.example            # Variables de entorno del frontend
├── docs/
│   ├── contrato-api.md                 # Contrato de endpoints y formato de errores
│   ├── MiniAula.postman_collection.json # Colección Postman v2.1 importable
│   └── openapi.yaml                    # Especificación OpenAPI 3.0.3
├── docker-compose.yml          # Servicio de base de datos MySQL 8.4 con volumen
├── .env.example                # Plantilla de variables de entorno del monorepo
└── README.md
```

---

## Requisitos previos

- **Docker** y **Docker Compose**
- **Node.js 20+** y **npm** (para desarrollo local y ejecución de migraciones/seed)

---

## Configuración de variables de entorno

1. En la raíz del repositorio, copia `.env.example` a `.env`:

```bash
cp .env.example .env
```

Variables principales en `.env`:

```dotenv
MYSQL_ROOT_PASSWORD=cambiar_clave_root
MYSQL_DATABASE=miniaula
MYSQL_USER=miniaula_user
MYSQL_PASSWORD=cambiar_clave_usuario

DB_HOST=localhost
DB_PORT=3307

PORT=3000
CORS_ORIGIN=http://localhost:5173

JWT_SECRET=colocar_clave_secreta
JWT_EXPIRES_IN=1d

SEED_DEMO_PASSWORD=DemoPass123!
```

2. En la carpeta `web/`, copia `web/.env.example` a `web/.env`:

```bash
cp web/.env.example web/.env
```

```dotenv
VITE_API_URL=http://localhost:3000/api
```

> Nunca subas archivos `.env` al repositorio (están ignorados en `.gitignore`).

---

## Cómo levantar el proyecto

### 1. Base de datos con Docker Compose

Desde la raíz del monorepo:

```bash
docker compose up -d
```

Esto inicia el contenedor `miniaula_mysql` (MySQL 8.4) expuesto en el puerto local `3307` con volumen persistente `miniaula_db_data`.

### 2. Migraciones y datos de prueba (seed)

Instala las dependencias del backend, ejecuta las migraciones de Sequelize y corre el seed de demostración:

```bash
cd api
npm install
npx sequelize-cli db:migrate
npm run seed:demo
```

> El script `api/seeds/demo.js` lee `SEED_DEMO_PASSWORD` (mínimo 8 caracteres) desde `.env` y es idempotente (puede ejecutarse más de una vez sin duplicar registros).

### 3. Ejecutar en desarrollo local

- **Backend (`api/`):**
  ```bash
  cd api
  npm run dev
  ```
  Disponible en `http://localhost:3000` (health check en `GET http://localhost:3000/api/health`).

- **Frontend (`web/`):**
  ```bash
  cd web
  npm install
  npm run dev
  ```
  Disponible en `http://localhost:5173`.

### 4. Construir imagen Docker del frontend (Nginx multi-etapa)

```bash
docker build -t miniaula-web --build-arg VITE_API_URL=http://localhost:3000/api ./web
docker run -p 8080:80 miniaula-web
```

---

## Usuarios de prueba (Seed de demostración)

Todos los usuarios creados por `npm run seed:demo` comparten la contraseña configurada en la variable `SEED_DEMO_PASSWORD` de tu `.env` (por ejemplo `DemoPass123!`):

| Rol | Nombre | Email |
|---|---|---|
| **Instructor** | Instructor Demo 1 | `instructor.demo1@example.com` |
| **Instructor** | Instructor Demo 2 | `instructor.demo2@example.com` |
| **Estudiante** | Estudiante Demo 1 | `estudiante.demo1@example.com` |
| **Estudiante** | Estudiante Demo 2 | `estudiante.demo2@example.com` |
| **Estudiante** | Estudiante Demo 3 | `estudiante.demo3@example.com` |

El seed crea además **3 cursos publicados** con **5 lecciones cada uno** (4 de contenido + 1 cuestionario final con nota mínima `70` y 2 preguntas):
- `DEMO - Microsoft Excel` (`instructor.demo1@example.com`)
- `DEMO - Fundamentos de Programacion` (`instructor.demo1@example.com`)
- `DEMO - Bases de Datos` (`instructor.demo2@example.com`)

---

## Resumen de endpoints principales (`/api`)

Documentación detallada disponible en:
- Contrato REST: [`docs/contrato-api.md`](docs/contrato-api.md)
- Colección Postman v2.1: [`docs/MiniAula.postman_collection.json`](docs/MiniAula.postman_collection.json)
- Especificación OpenAPI 3.0.3: [`docs/openapi.yaml`](docs/openapi.yaml)

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/health` | Público | Verificación del servidor |
| `POST` | `/api/auth/register` | Público | Registro (`estudiante` / `instructor`) |
| `POST` | `/api/auth/login` | Público (rate limit) | Inicio de sesión y emisión de JWT |
| `GET` / `PUT` | `/api/users/me` | Autenticado | Consultar y editar el propio perfil |
| `GET` | `/api/cursos?q=&categoria=&page=&limit=` | Público | Catálogo de cursos publicados |
| `GET` | `/api/cursos/:id` | Público | Detalle y temario ordenado sin contenido |
| `POST` | `/api/cursos/:id/inscripcion` | Estudiante | Inscribirse en un curso publicado (409 duplicado) |
| `GET` | `/api/inscripciones/mias` | Estudiante | Mis cursos con porcentaje de avance |
| `GET` | `/api/cursos/:id/progreso` | Estudiante inscrito | Progreso individual y estado de lecciones |
| `GET` | `/api/lecciones/:id` | Estudiante inscrito | Contenido o preguntas públicas (`403` si bloqueada) |
| `POST` | `/api/lecciones/:id/completar` | Estudiante inscrito | Marcar lección de contenido como completada |
| `POST` | `/api/lecciones/:id/intentos` | Estudiante inscrito | Rendir cuestionario (máx. 3 intentos) |
| `GET` | `/api/instructor/cursos` | Instructor | Listar cursos propios con filtro por estado |
| `POST` | `/api/cursos` | Instructor | Crear curso en borrador |
| `PUT` / `DELETE` | `/api/cursos/:id` | Instructor dueño | Editar o eliminar curso sin inscritos |
| `PATCH` | `/api/cursos/:id/estado` | Instructor dueño | Publicar (mín. 1 lección) o archivar curso |
| `POST` | `/api/cursos/:id/lecciones` | Instructor dueño | Crear lección de contenido |
| `PUT` / `DELETE` | `/api/lecciones/:id` | Instructor dueño | Editar o eliminar lección de contenido |
| `PUT` | `/api/cursos/:id/lecciones/orden` | Instructor dueño | Reordenar lecciones del curso |
| `POST` | `/api/cursos/:id/cuestionarios` | Instructor dueño | Crear lección tipo cuestionario |
| `GET` / `POST` | `/api/cuestionarios/:id/preguntas` | Instructor dueño | Listar o crear preguntas de opción múltiple |
| `PUT` / `DELETE` | `/api/preguntas/:id` | Instructor dueño | Editar o eliminar pregunta |
| `GET` | `/api/instructor/cursos/:id/resumen` | Instructor dueño | Panel de métricas del curso |

---

## Checklist de pruebas manuales (MA-48)

### Visitante (sin sesión)
- [ ] Acceder a `/` y ver únicamente cursos en estado `publicado`.
- [ ] Probar búsqueda por título (`q`), filtro por `categoria` y botones de paginación.
- [ ] Abrir `/cursos/:id` y verificar que muestra el temario ordenado sin exponer contenido ni respuestas.
- [ ] Intentar entrar a `/mis-cursos`, `/perfil` o `/instructor/cursos` y confirmar redirección a `/login`.

### Estudiante
- [ ] Registrarse en `/registro` con rol `estudiante` y verificar validación de campos y error `409` si el email ya existe.
- [ ] Iniciar sesión en `/login`, recargar con `F5` y confirmar que la sesión sobrevive.
- [ ] Editar nombre/email en `/perfil` y verificar que se actualiza en la barra de navegación.
- [ ] Inscribirse en un curso desde `/cursos/:id` y comprobar que no permite inscripción duplicada (`409`).
- [ ] Abrir `/mis-cursos` y verificar barra de progreso y porcentaje de avance.
- [ ] Intentar abrir directamente la lección 2 sin haber completado la lección 1 y confirmar aviso de bloqueo `403`.
- [ ] Completar lecciones de contenido en orden secuencial y verificar desbloqueo de la siguiente.
- [ ] Rendir un cuestionario reprobando primero (verificar nota, badge **Reprobado**, intentos restantes y botón **Reintentar**) y luego aprobando (verificar badge **Aprobado**, mejor nota histórica y desbloqueo de la siguiente lección / finalización del curso).
- [ ] Cerrar sesión desde el `Navbar` y confirmar limpieza de `localStorage`.

### Instructor
- [ ] Iniciar sesión como instructor (`instructor.demo1@example.com`).
- [ ] Crear un nuevo curso en `/instructor/cursos/nuevo` y confirmar que nace en estado `borrador`.
- [ ] Intentar publicar un curso sin lecciones y verificar error claro (`409`).
- [ ] Agregar lecciones de contenido (texto y video), crear un cuestionario con preguntas de opción múltiple y reordenar lecciones con subir/bajar.
- [ ] Publicar el curso y verificar que aparece en el catálogo público `/`.
- [ ] Intentar eliminar un curso con estudiantes inscritos y confirmar bloqueo (`409`); archivarlo como alternativa.
- [ ] Abrir `/instructor/cursos/:id/panel` y verificar inscritos, progreso promedio, nota promedio y lección con mayor detención.

### Responsivo y errores
- [ ] Inspeccionar todas las vistas a `375px` de ancho verificando menú hamburguesa y ausencia de scroll horizontal.
- [ ] Confirmar que cualquier error de la API devuelve `{ error: { code, message, details } }`.

---

## Video de demostración y autoras

- **Enlace al video de demostración (5–8 min):** _(Pendiente de agregar enlace de YouTube no listado o Google Drive con acceso para el docente)_
- **Autoras:**
  - Gabriela Delgado (`VariniaD`)
  - Natalia Vargas(`vargaszentenonatalia`)
