import { Router } from 'express';

import autenticar from '../middlewares/auth.middleware.js';

import autorizarRoles from '../middlewares/role.middleware.js';

import validar from '../middlewares/validate.middleware.js';

import {
    crearCuestionarioSchema
} from '../schemas/cuestionario.schema.js';

import {
    crearPreguntaSchema,
    editarPreguntaSchema
} from '../schemas/pregunta.schema.js';

import {
    crearCuestionario,
    crearPregunta,
    listarPreguntas,
    editarPregunta,
    eliminarPregunta
} from '../controllers/cuestionario.controller.js';


// Rutas relacionadas con cursos
const cuestionariosDeCurso = Router();

// Rutas de cuestionarios
const cuestionarios = Router();

// Rutas de preguntas
const preguntas = Router();


// Crear un cuestionario dentro de un curso
cuestionariosDeCurso.post(
    '/:id/cuestionarios',
    autenticar,
    autorizarRoles('instructor'),
    validar(crearCuestionarioSchema),
    crearCuestionario
);


// Agregar una pregunta al cuestionario
cuestionarios.post(
    '/:id/preguntas',
    autenticar,
    autorizarRoles('instructor'),
    validar(crearPreguntaSchema),
    crearPregunta
);


// Consultar las preguntas del cuestionario
cuestionarios.get(
    '/:id/preguntas',
    autenticar,
    autorizarRoles('instructor'),
    listarPreguntas
);


// Editar una pregunta
preguntas.put(
    '/:id',
    autenticar,
    autorizarRoles('instructor'),
    validar(editarPreguntaSchema),
    editarPregunta
);


// Eliminar una pregunta
preguntas.delete(
    '/:id',
    autenticar,
    autorizarRoles('instructor'),
    eliminarPregunta
);


export {
    cuestionariosDeCurso,
    cuestionarios,
    preguntas
};