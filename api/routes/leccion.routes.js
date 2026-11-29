import { Router } from 'express';

import autenticar from '../middlewares/auth.middleware.js';

import autorizarRoles from '../middlewares/role.middleware.js';

import validar from '../middlewares/validate.middleware.js';

import {
    crearLeccionSchema,
    editarLeccionSchema
} from '../schemas/leccion.schema.js';

import {
    crearLeccion,
    editarLeccion,
    eliminarLeccion
} from '../controllers/leccion.controller.js';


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


export {
    leccionesDeCurso,
    lecciones
};