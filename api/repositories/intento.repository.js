import sequelize from '../config/database.js';

import { Op } from 'sequelize';

import { Pregunta, Progreso, Inscripcion, Leccion } from '../models/index.js';


// Consultar las preguntas con sus respuestas correctas
// Esta funcion solamente se utiliza internamente en el servidor.
export const listarPreguntas = async (leccionId) => {

    return await Pregunta.findAll({

        where: { leccionId },

        order: [
            ['id', 'ASC']
        ]

    });

};


// Ejecutar una operacion dentro de una transaccion
export const ejecutarTransaccion = async (operacion) => {

    return await sequelize.transaction(operacion);

};


// Bloquear temporalmente la inscripcion durante la evaluacion
export const bloquearInscripcion = async (
    inscripcionId,
    estudianteId,
    transaccion
) => {

    return await Inscripcion.findOne({

        where: {
            id: inscripcionId,
            estudianteId
        },

        transaction: transaccion,

        lock: transaccion.LOCK.UPDATE

    });

};


// Buscar o crear el progreso del cuestionario
export const buscarOCrearProgreso = async (
    inscripcionId,
    leccionId,
    transaccion
) => {

    const [progreso] = await Progreso.findOrCreate({

        where: {
            inscripcionId,
            leccionId
        },

        defaults: {
            completada: false,
            intentos: 0,
            mejorNota: null,
            actualizadoEn: new Date()
        },

        transaction: transaccion

    });

    return progreso;

};


// Guardar los resultados del intento
export const actualizarProgreso = async (
    progreso,
    datos,
    transaccion
) => {

    return await progreso.update(
        datos,
        { transaction: transaccion }
    );

};

// Verificar si el estudiante completo todas las lecciones del curso
export const verificarCursoCompletado = async (
    cursoId,
    inscripcionId,
    transaccion
) => {

    // Obtener las lecciones del curso
    const lecciones = await Leccion.findAll({

        where: { cursoId },

        attributes: ['id'],

        transaction: transaccion

    });

    if (lecciones.length === 0) {
        return false;
    }

    // Obtener los identificadores de las lecciones
    const idsLecciones = lecciones.map(
        (leccion) => leccion.id
    );

    // Contar las lecciones completadas del estudiante
    const completadas = await Progreso.count({

        where: {
            inscripcionId,
            completada: true,
            leccionId: {
                [Op.in]: idsLecciones
            }
        },

        transaction: transaccion

    });

    // El curso esta completo cuando todas sus lecciones lo estan
    return completadas === lecciones.length;

};


// Marcar la inscripcion como completada
export const marcarInscripcionCompletada = async (
    inscripcion,
    transaccion
) => {

    return await inscripcion.update(
        { completado: true },
        { transaction: transaccion }
    );

};