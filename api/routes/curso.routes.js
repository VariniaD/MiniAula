import { Router } from 'express';

import * as cursoController from '../controllers/curso.controller.js';

import * as inscripcionController from '../controllers/inscripcion.controller.js';

import autenticar from '../middlewares/auth.middleware.js';

import autorizarRoles from '../middlewares/role.middleware.js';

import validar from '../middlewares/validate.middleware.js';

import { idParamSchema } from '../schemas/params.schema.js';

import verificarPropiedadCurso from '../middlewares/propiedad.middleware.js';

import {
    crearCursoSchema,
    editarCursoSchema,
    listarCursosQuerySchema,
    cambiarEstadoCursoSchema
} from '../schemas/curso.schema.js';

const router = Router();

// Catálogo público de cursos publicados 
router.get(
    '/',
    validar(listarCursosQuerySchema, 'query'),
    cursoController.listarCatalogo
);

// Consultar el progreso individual del estudiante
router.get(
    '/:id/progreso',
    autenticar,
    autorizarRoles('estudiante'),
    validar(idParamSchema, 'params'),
    cursoController.obtenerProgresoCurso
);

// Detalle público de curso publicado con temario sin contenido
router.get(
    '/:id',
    validar(idParamSchema, 'params'),
    cursoController.obtenerDetallePublico
);

// Inscripción de estudiante en un curso publicado sin duplicados
router.post(
    '/:id/inscripcion',
    autenticar,
    autorizarRoles('estudiante'),
    validar(idParamSchema, 'params'),
    inscripcionController.inscribirse
);

// Crear curso: solo instructores
router.post(
    '/',
    autenticar,
    autorizarRoles('instructor'),
    validar(crearCursoSchema),
    cursoController.crearCurso
);

// Editar curso: solo su instructor propietario
router.put(
    '/:id',
    autenticar,
    autorizarRoles('instructor'),
    validar(idParamSchema, 'params'),
    verificarPropiedadCurso,
    validar(editarCursoSchema),
    cursoController.editarCurso
);

// Publicar o archivar un curso
router.patch(
    '/:id/estado',
    autenticar,
    autorizarRoles('instructor'),
    validar(idParamSchema, 'params'),
    verificarPropiedadCurso,
    validar(cambiarEstadoCursoSchema),
    cursoController.cambiarEstadoCurso
);

// Eliminar un curso sin estudiantes inscritos
router.delete(
    '/:id',
    autenticar,
    autorizarRoles('instructor'),
    validar(idParamSchema, 'params'),
    verificarPropiedadCurso,
    cursoController.eliminarCurso
);

export default router;