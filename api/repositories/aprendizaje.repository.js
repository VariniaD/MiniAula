import { Leccion, Inscripcion, Progreso, Pregunta } from '../models/index.js';

import { Op } from 'sequelize';


// Buscar una leccion
export const buscarLeccion = async (id) => {

    return await Leccion.findByPk(id);

};


// Buscar la inscripcion de un estudiante
export const buscarInscripcion = async (
    estudianteId,
    cursoId
) => {

    return await Inscripcion.findOne({

        where: {
            estudianteId,
            cursoId
        }

    });

};


// Listar las lecciones de un curso en orden
export const listarLecciones = async (cursoId) => {

    return await Leccion.findAll({

        where: { cursoId },

        order: [
            ['orden', 'ASC'],
            ['id', 'ASC']
        ]

    });

};


// Buscar el progreso de una leccion
export const buscarProgreso = async (
    inscripcionId,
    leccionId
) => {

    return await Progreso.findOne({

        where: {
            inscripcionId,
            leccionId
        }

    });

};


// Marcar una leccion como completada
export const marcarCompletada = async (
    inscripcionId,
    leccionId
) => {

    // Buscar o crear el registro de progreso
    const [progreso, creado] = await Progreso.findOrCreate({

        where: {
            inscripcionId,
            leccionId
        },

        defaults: {
            completada: true,
            intentos: 0,
            mejorNota: null,
            actualizadoEn: new Date()
        }

    });

    // Si ya existia, actualizarlo solamente si estaba pendiente
    if (!creado && !progreso.completada) {

        await progreso.update({
            completada: true,
            actualizadoEn: new Date()
        });

    }

    return progreso;

};


// Consultar preguntas sin revelar respuestas correctas
export const listarPreguntasPublicas = async (leccionId) => {

    return await Pregunta.findAll({

        where: { leccionId },

        attributes: [
            'id',
            'enunciado',
            'opciones'
        ],

        order: [
            ['id', 'ASC']
        ]

    });

};

// Verificar si todas las lecciones de un curso estan completadas
export const finalizarInscripcionSiCorresponde = async (
    inscripcionId,
    cursoId
) => {

    // Obtener las lecciones pertenecientes al curso
    const lecciones = await Leccion.findAll({

        where: { cursoId },

        attributes: ['id']

    });

    if (lecciones.length === 0) {
        return false;
    }

    const idsLecciones = lecciones.map(
        (leccion) => leccion.id
    );

    // Contar las lecciones completadas por el estudiante
    const completadas = await Progreso.count({

        where: {
            inscripcionId,
            completada: true,
            leccionId: {
                [Op.in]: idsLecciones
            }
        },

        distinct: true,
        col: 'leccionId'

    });

    // Si faltan lecciones, el curso continua pendiente
    if (completadas !== lecciones.length) {
        return false;
    }

    // Marcar la inscripcion como finalizada
    await Inscripcion.update(
        { completado: true },
        {
            where: {
                id: inscripcionId,
                cursoId
            }
        }
    );

    return true;

};