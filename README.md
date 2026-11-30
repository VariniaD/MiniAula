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
├── docker-compose.yml          # Orquestación de MySQL, API y frontend
├── .env.example                # Plantilla de variables de entorno del monorepo
└── README.md
```

---
## Requisitos previos

Para ejecutar MiniAula se necesita:

- Docker Desktop instalado y en funcionamiento.
- Docker Compose (incluido en Docker Desktop).
- Puerto `8080` disponible.

**Nota:** No es necesario instalar Node.js, npm ni MySQL en el equipo para ejecutar el proyecto mediante Docker.

---

## Cómo levantar el proyecto con Docker

MiniAula utiliza Docker Compose para ejecutar tres servicios:

| Servicio | Tecnología | Función |
|---|---|---|
| `db` | MySQL 8.4 | Almacena los datos del sistema. |
| `api` | Node.js + Express | Ejecuta la API REST y las reglas de negocio. |
| `web` | React + Nginx | Publica la interfaz y comunica las solicitudes con la API. |

### 1. Iniciar el proyecto

Abre una terminal desde la carpeta principal de MiniAula y ejecuta:

```powershell
docker compose up -d --build
```

Este comando construye e inicia los tres servicios.

Durante el inicio, el backend ejecuta automáticamente:

- Las migraciones de Sequelize.
- El seed de demostración.
- El servidor Express.

No es necesario ejecutar estos procesos manualmente.

### 2. Verificar los servicios

Ejecuta:

```powershell
docker compose ps
```

Los servicios deben aparecer iniciados y los que tienen comprobación de salud deben alcanzar el estado `healthy`.

Para consultar los registros del backend:

```powershell
docker compose logs --tail 80 api
```

### 3. Acceder a MiniAula

Una vez iniciados los servicios, abre en el navegador:

**Aplicación web:**

http://localhost:8080

**Verificación de la API:**

http://localhost:8080/api/health

Nginx sirve el frontend y redirige las solicitudes `/api` al backend Express.

---

## Cómo detener y volver a iniciar el proyecto

### Detener los servicios

```powershell
docker compose stop
```

Este comando detiene los contenedores sin eliminar los datos almacenados.

### Volver a iniciar los servicios

```powershell
docker compose up -d
```

### Detener y eliminar los contenedores

```powershell
docker compose down
```

Los datos de MySQL se mantienen en un volumen persistente de Docker.

**Importante:** No utilizar `docker compose down -v` si se desea conservar la información de la base de datos, porque elimina también los volúmenes del proyecto.

---

## Configuración de variables de entorno

Para realizar una demostración local desde una copia nueva del repositorio, **no es obligatorio crear archivos `.env`**.

El archivo `docker-compose.yml` contiene valores predeterminados de demostración y configura automáticamente las conexiones entre MySQL, Express y Nginx.

Si es necesario personalizar las credenciales, se puede utilizar `.env.example` como referencia para crear un archivo `.env` en la raíz del proyecto.

Las variables principales son:

- `MYSQL_ROOT_PASSWORD`: contraseña del administrador de MySQL.
- `MYSQL_DATABASE`: nombre de la base de datos.
- `MYSQL_USER`: usuario de MySQL.
- `MYSQL_PASSWORD`: contraseña del usuario de MySQL.
- `JWT_SECRET`: clave utilizada para firmar los tokens JWT.
- `SEED_DEMO_PASSWORD`: contraseña de los usuarios de demostración.

**Seguridad:** Los valores predeterminados son exclusivos para pruebas locales. No deben utilizarse en producción. Las contraseñas y claves reales deben ser seguras y mantenerse fuera del repositorio.

Para ejecutar el frontend con Docker tampoco es necesario crear `web/.env`, porque Docker configura `VITE_API_URL=/api` durante su construcción.

---

## Usuarios de prueba (Seed de demostración)

Al iniciar MiniAula con Docker Compose, el backend ejecuta automáticamente el seed de demostración y configura los usuarios y cursos necesarios para realizar las pruebas.

Todos los usuarios utilizan la contraseña definida en `SEED_DEMO_PASSWORD`.

**Contraseña predeterminada para la demostración local:** `DemoPass123!`

| Rol | Nombre | Email |
|---|---|---|
| **Instructor** | Instructor Demo 1 | `instructor.demo1@example.com` |
| **Instructor** | Instructor Demo 2 | `instructor.demo2@example.com` |
| **Estudiante** | Estudiante Demo 1 | `estudiante.demo1@example.com` |
| **Estudiante** | Estudiante Demo 2 | `estudiante.demo2@example.com` |
| **Estudiante** | Estudiante Demo 3 | `estudiante.demo3@example.com` |

### Cursos de demostración

El seed configura **6 cursos publicados**, distribuidos entre los dos instructores:

1. `DEMO - Microsoft Excel` — Instructor Demo 1.
2. `DEMO - Fundamentos de Programacion` — Instructor Demo 1.
3. `DEMO - Bases de Datos` — Instructor Demo 2.
4. `DEMO - Introduccion a HTML y CSS` — Instructor Demo 1.
5. `DEMO - Analisis de Datos` — Instructor Demo 1.
6. `DEMO - Seguridad Informatica` — Instructor Demo 2.

Cada curso contiene:

- **4 lecciones de contenido.**
- **1 cuestionario final.**
- **2 preguntas de opción múltiple.**
- **Nota mínima de aprobación: 70.**

El seed utiliza operaciones que evitan duplicar los usuarios, cursos, lecciones y preguntas de demostración cuando se ejecuta nuevamente.

**Nota de seguridad:** Estas credenciales son exclusivas para pruebas locales y no deben utilizarse en un entorno de producción.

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
| `GET` | `/api/instructor/cursos/:id` | Instructor dueño | Consultar los datos de un curso propio |
| `POST` | `/api/cursos` | Instructor | Crear curso en borrador |
| `PUT` / `DELETE` | `/api/cursos/:id` | Instructor dueño | Editar o eliminar curso sin inscritos |
| `PATCH` | `/api/cursos/:id/estado` | Instructor dueño | Publicar (mín. 1 lección) o archivar curso |
| `POST` | `/api/cursos/:id/lecciones` | Instructor dueño | Crear lección de contenido |
| `PUT` / `DELETE` | `/api/lecciones/:id` | Instructor dueño | Editar o eliminar lección de contenido |
| `PUT` / `PATCH` | `/api/cursos/:id/lecciones/orden` | Instructor dueño | Reordenar lecciones del curso |
| `POST` | `/api/cursos/:id/cuestionarios` | Instructor dueño | Crear lección tipo cuestionario |
| `GET` / `POST` | `/api/cuestionarios/:id/preguntas` | Instructor dueño | Listar o crear preguntas de opción múltiple |
| `POST` | `/api/lecciones/:id/preguntas` | Instructor dueño | Crear preguntas desde una lección de tipo cuestionario |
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

- **Video de demostración del proyecto:** [Ver video en Google Drive](https://drive.google.com/file/d/1hQUm-mQ1b4LHsuHsYZyB6BhQDZIQPls5/view?usp=sharing)

- **Autoras:**
  - Gabriela Delgado (`VariniaD`)
  - Natalia Vargas (`vargaszentenonatalia`)
