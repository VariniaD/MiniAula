import { Router } from 'express';

import autenticar from '../middlewares/auth.middleware.js';

import autorizarRoles from '../middlewares/role.middleware.js';

import validar from '../middlewares/validate.middleware.js';

import { crearPreguntaSchema } from '../schemas/pregunta.schema.js';

import { crearPregunta } from '../controllers/cuestionario.controller.js';

import { crearLeccionSchema, editarLeccionSchema, reordenarLeccionesSchema } from '../schemas/leccion.schema.js';

import { crearLeccion, editarLeccion, eliminarLeccion, reordenarLecciones } from '../controllers/leccion.controller.js';

import { obtenerLeccion, completarLeccion } from '../controllers/aprendizaje.controller.js';

import verificarInscripcionLeccion from '../middlewares/inscripcion.middleware.js';

import {rendirCuestionarioSchema} from '../schemas/intento.schema.js';

import {rendirCuestionario} from '../controllers/intento.controller.js';

// Rutas asociadas a cursos
const leccionesDeCurso = Router();

// Rutas asociadas a lecciones
const lecciones = Router();


// Crear una lección dentro de un curso
leccionesDeCurso.post(
    '/:id/lecciones',
    autenticar,
    autorizarRoles('instructor'),
    validar(crearLeccionSchema),
    crearLeccion
);

// Reordenar las lecciones de un curso
leccionesDeCurso.put(
    '/:id/lecciones/orden',
    autenticar,
    autorizarRoles('instructor'),
    validar(reordenarLeccionesSchema),
    reordenarLecciones
);

// Reordenar lecciones mediante PATCH
// Metodo solicitado en el contrato del docente
leccionesDeCurso.patch(
    '/:id/lecciones/orden',
    autenticar,
    autorizarRoles('instructor'),
    validar(reordenarLeccionesSchema),
    reordenarLecciones
);

// Editar una lección
lecciones.put(
    '/:id',
    autenticar,
    autorizarRoles('instructor'),
    validar(editarLeccionSchema),
    editarLeccion
);


// Eliminar una lección
lecciones.delete(
    '/:id',
    autenticar,
    autorizarRoles('instructor'),
    eliminarLeccion
);

// Crear preguntas en una leccion de tipo cuestionario
lecciones.post(
    '/:id/preguntas',
    autenticar,
    autorizarRoles('instructor'),
    validar(crearPreguntaSchema),
    crearPregunta
);

// Consultar una leccion desbloqueada
lecciones.get(
    '/:id',
    autenticar,
    autorizarRoles('estudiante'),
    verificarInscripcionLeccion,
    obtenerLeccion
);

// Completar una leccion de contenido
lecciones.post(
    '/:id/completar',
    autenticar,
    autorizarRoles('estudiante'),
    verificarInscripcionLeccion,
    completarLeccion
);

// Rendir un cuestionario
lecciones.post(
    '/:id/intentos',
    autenticar,
    autorizarRoles('estudiante'),
    verificarInscripcionLeccion,
    validar(rendirCuestionarioSchema),
    rendirCuestionario
);

export {
    leccionesDeCurso,
    lecciones
};