import * as intentoRepository from '../repositories/intento.repository.js';

import { verificarAcceso } from './aprendizaje.service.js';

import AppError from '../utils/AppError.js';


// Rendir un cuestionario y calcular su calificacion
export const rendirCuestionario = async (
    idLeccion,
    respuestas,
    estudianteId
) => {

    // Verificar inscripcion y acceso secuencial
    const { leccion, inscripcion } = await verificarAcceso(
        idLeccion,
        estudianteId
    );

    // Solo se pueden rendir lecciones de tipo cuestionario
    if (leccion.tipo !== 'cuestionario') {

        throw new AppError(
            'Esta leccion no es un cuestionario',
            400
        );

    }

    // Consultar las preguntas y las respuestas correctas
    const preguntas = await intentoRepository.listarPreguntas(
        leccion.id
    );

    if (preguntas.length === 0) {

        throw new AppError(
            'El cuestionario no tiene preguntas',
            409
        );

    }

    // Verificar que se respondieron todas las preguntas
    if (respuestas.length !== preguntas.length) {

        throw new AppError(
            'Debes responder todas las preguntas del cuestionario',
            400
        );

    }

    // Relacionar cada pregunta con la respuesta del estudiante
    const respuestasPorId = new Map(
        respuestas.map((respuesta) => [
            respuesta.preguntaId,
            respuesta.indiceOpcion
        ])
    );

    // Validar que las preguntas correspondan al cuestionario
    for (const pregunta of preguntas) {

        if (!respuestasPorId.has(pregunta.id)) {

            throw new AppError(
                'Las respuestas no corresponden al cuestionario',
                400
            );

        }

        const indice = respuestasPorId.get(pregunta.id);

        // Verificar que la opcion seleccionada exista
        if (indice >= pregunta.opciones.length) {

            throw new AppError(
                'Una respuesta contiene una opcion invalida',
                400
            );

        }

    }

    // Calcular respuestas correctas en el servidor
    const correctas = preguntas.filter((pregunta) => {

        return respuestasPorId.get(pregunta.id) ===
            pregunta.indiceCorrecto;

    }).length;

    // Calcular nota sobre 100 puntos
    const nota = Math.round(
        (correctas / preguntas.length) * 100
    );

    const notaMinima = leccion.notaMinima ?? 0;

    // Registrar el intento de forma segura
    return await intentoRepository.ejecutarTransaccion(
        async (transaccion) => {

            // Bloquear la inscripcion para evitar intentos simultaneos
            const inscripcionBloqueada =
                await intentoRepository.bloquearInscripcion(
                    inscripcion.id,
                    estudianteId,
                    transaccion
                );

            if (!inscripcionBloqueada) {

                throw new AppError(
                    'Inscripcion no encontrada',
                    403
                );

            }

            // Consultar o crear el progreso del cuestionario
            const progreso =
                await intentoRepository.buscarOCrearProgreso(
                    inscripcion.id,
                    leccion.id,
                    transaccion
                );

            // RN-03: Maximo tres intentos
            if (progreso.intentos >= 3) {

                throw new AppError(
                    'Has alcanzado el maximo de tres intentos',
                    409
                );

            }

            const intentos = progreso.intentos + 1;

            // Conservar la mejor nota obtenida
            const mejorNota = Math.max(
                progreso.mejorNota ?? 0,
                nota
            );

            // Verificar si aprobo este intento
            const aprobado = nota >= notaMinima;

            // Mantener aprobada la evaluacion si ya habia aprobado
            const completada =
                progreso.completada ||
                mejorNota >= notaMinima;

            // Guardar los resultados
            await intentoRepository.actualizarProgreso(
                progreso,
                {
                    intentos,
                    mejorNota,
                    completada,
                    actualizadoEn: new Date()
                },
                transaccion
            );

            // Verificar si el estudiante completo todas las lecciones
            const cursoFinalizado =
                await intentoRepository.verificarCursoCompletado(
                    leccion.cursoId,
                    inscripcion.id,
                    transaccion
                );

            // Actualizar la inscripcion si completo el curso
            if (cursoFinalizado && !inscripcionBloqueada.completado) {

                await intentoRepository.marcarInscripcionCompletada(
                    inscripcionBloqueada,
                    transaccion
                );

            }

            // Respuesta para el estudiante
            return {
                nota,
                aprobado,
                mejorNota,
                intentos,
                intentosRestantes: 3 - intentos,
                completada
            };

        }
    );

};