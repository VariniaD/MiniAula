import * as aprendizajeRepository from '../repositories/aprendizaje.repository.js';

import AppError from '../utils/AppError.js';


// Validar identificadores
const validarId = (id) => {

    const numero = Number(id);

    if (!Number.isInteger(numero) || numero <= 0) {
        throw new AppError('ID invalido', 400);
    }

    return numero;

};


// Verificar si el estudiante puede acceder a la leccion
export const verificarAcceso = async (idLeccion, estudianteId) => {

    const leccionId = validarId(idLeccion);

    // Buscar la leccion
    const leccion = await aprendizajeRepository.buscarLeccion(
        leccionId
    );

    if (!leccion) {
        throw new AppError('Leccion no encontrada', 404);
    }

    // Verificar que el estudiante este inscrito
    const inscripcion = await aprendizajeRepository.buscarInscripcion(
        estudianteId,
        leccion.cursoId
    );

    if (!inscripcion) {
        throw new AppError(
            'Debes estar inscrito para acceder a esta leccion',
            403
        );
    }

    // Obtener las lecciones ordenadas
    const lecciones = await aprendizajeRepository.listarLecciones(
        leccion.cursoId
    );

    // Buscar la posicion de la leccion solicitada
    const posicion = lecciones.findIndex(
        (item) => item.id === leccion.id
    );

    if (posicion === -1) {
        throw new AppError('Leccion no encontrada', 404);
    }

    // La primera leccion siempre esta desbloqueada
    if (posicion > 0) {

        // Obtener la leccion anterior
        const anterior = lecciones[posicion - 1];

        // Consultar su progreso
        const progresoAnterior =
            await aprendizajeRepository.buscarProgreso(
                inscripcion.id,
                anterior.id
            );

        // Verificar que este completada
        if (!progresoAnterior?.completada) {

            throw new AppError(
                'Debes completar la leccion anterior',
                403
            );

        }

        // Si la anterior era cuestionario, verificar aprobacion
        if (anterior.tipo === 'cuestionario') {

            const notaMinima = anterior.notaMinima ?? 0;

            if (
                progresoAnterior.mejorNota === null ||
                progresoAnterior.mejorNota < notaMinima
            ) {

                throw new AppError(
                    'Debes aprobar el cuestionario anterior',
                    403
                );

            }

        }

    }

    return {
        leccion,
        inscripcion
    };

};


// Consultar el contenido de una leccion desbloqueada
export const obtenerLeccion = async (
    idLeccion,
    estudianteId
) => {

    const { leccion } = await verificarAcceso(
        idLeccion,
        estudianteId
    );

    // Leccion de contenido
    if (leccion.tipo === 'contenido') {

        return {
            id: leccion.id,
            titulo: leccion.titulo,
            tipo: leccion.tipo,
            contenido: leccion.contenido,
            videoUrl: leccion.videoUrl,
            orden: leccion.orden,
            cursoId: leccion.cursoId
        };

    }

    // Cuestionario: no enviar respuestas correctas
    const preguntas =
        await aprendizajeRepository.listarPreguntasPublicas(
            leccion.id
        );

    return {
        id: leccion.id,
        titulo: leccion.titulo,
        tipo: leccion.tipo,
        orden: leccion.orden,
        notaMinima: leccion.notaMinima,
        cursoId: leccion.cursoId,
        preguntas
    };

};


// Completar una leccion de contenido
export const completarLeccion = async (
    idLeccion,
    estudianteId
) => {

    const { leccion, inscripcion } = await verificarAcceso(
        idLeccion,
        estudianteId
    );

    // Los cuestionarios deben aprobarse, no marcarse manualmente
    if (leccion.tipo !== 'contenido') {

        throw new AppError(
            'Los cuestionarios deben completarse mediante una evaluacion',
            400
        );

    }

    // Registrar el progreso
    const progreso = await aprendizajeRepository.marcarCompletada(
        inscripcion.id,
        leccion.id
    );

    // Verificar si el estudiante termino todas las lecciones
    const cursoCompletado =
        await aprendizajeRepository.finalizarInscripcionSiCorresponde(
            inscripcion.id,
            leccion.cursoId
        );

    return {
        mensaje: 'Leccion completada correctamente',
        cursoCompletado,
        progreso: {
            id: progreso.id,
            inscripcionId: progreso.inscripcionId,
            leccionId: progreso.leccionId,
            completada: progreso.completada
        }
    };

};