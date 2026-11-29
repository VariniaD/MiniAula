import {
    Curso,
    Leccion,
    Inscripcion,
    Progreso
} from '../models/index.js';


// Buscar el curso solicitado
export const buscarCurso = async (cursoId) => {

    return await Curso.findByPk(cursoId, {

        attributes: [
            'id',
            'titulo',
            'estado',
            'instructorId'
        ]

    });

};


// Consultar las lecciones del curso
export const listarLecciones = async (cursoId) => {

    return await Leccion.findAll({

        where: { cursoId },

        attributes: [
            'id',
            'titulo',
            'tipo',
            'orden'
        ],

        order: [
            ['orden', 'ASC'],
            ['id', 'ASC']
        ]

    });

};


// Consultar estudiantes inscritos y sus progresos
export const listarInscripciones = async (cursoId) => {

    return await Inscripcion.findAll({

        where: { cursoId },

        attributes: [
            'id',
            'estudianteId',
            'completado'
        ],

        include: [
            {
                model: Progreso,
                as: 'progresos',

                attributes: [
                    'leccionId',
                    'completada',
                    'intentos',
                    'mejorNota'
                ]
            }
        ]

    });

};