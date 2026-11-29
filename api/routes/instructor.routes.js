import { Router } from 'express';
import { z } from 'zod';

import autenticar from '../middlewares/auth.middleware.js';
import autorizarRoles from '../middlewares/role.middleware.js';

import AppError from '../utils/AppError.js';

import * as cursoController from '../controllers/curso.controller.js';

import * as estadisticaController from '../controllers/estadistica.controller.js';

const router = Router();

// Validar los parámetros del listado
const listadoSchema = z.object({

    page: z.coerce
        .number()
        .int()
        .min(1)
        .default(1),

    limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(100)
        .default(10),

    estado: z.enum([
        'borrador',
        'publicado',
        'archivado'
    ]).optional()

}).strict();

// Middleware para validar la consulta
const validarListado = (req, res, next) => {

    const resultado = listadoSchema.safeParse(req.query);

    if (!resultado.success) {

        return next(
            new AppError(
                'Parametros de consulta invalidos',
                400
            )
        );

    }

    // Guardar los filtros validados
    req.filtrosCursos = resultado.data;

    next();

};

// Consultar cursos del instructor
router.get(
    '/cursos',
    autenticar,
    autorizarRoles('instructor'),
    validarListado,
    cursoController.listarCursosInstructor
);

// Validar el identificador para consultar estadisticas
const validarIdCurso = (req, res, next) => {

    const resultado = z.coerce.number()
        .int()
        .positive()
        .safeParse(req.params.id);

    if (!resultado.success) {
        return next(
            new AppError('ID de curso invalido', 400)
        );
    }

    next();

};


// Consultar el resumen estadistico de un curso
router.get(
    '/cursos/:id/resumen',
    autenticar,
    autorizarRoles('instructor'),
    validarIdCurso,
    estadisticaController.obtenerResumenCurso
);

// Consultar curso y lecciones completas del instructor
router.get(
    '/cursos/:id',
    autenticar,
    autorizarRoles('instructor'),
    validarIdCurso,
    cursoController.obtenerCursoInstructor
);

export default router;