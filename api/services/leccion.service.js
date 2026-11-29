import * as leccionRepository from '../repositories/leccion.repository.js';

import AppError from '../utils/AppError.js';

// Validar que el ID sea un entero positivo
const validarId = (id) => {

    const numero = Number(id);

    if (!Number.isInteger(numero) || numero <= 0) {
        throw new AppError('ID invalido', 400);
    }

    return numero;

};

// Verificar que el curso exista y pertenezca al instructor
const verificarCursoPropio = async (cursoId, instructorId) => {

    const curso = await leccionRepository.buscarCursoPorId(cursoId);

    if (!curso) {
        throw new AppError('Curso no encontrado', 404);
    }

    if (curso.instructorId !== instructorId) {
        throw new AppError(
            'No tienes permiso para modificar este curso',
            403
        );
    }

    return curso;

};

// Crear una lección de contenido
export const crearLeccion = async (idCurso, datos, instructorId) => {

    const cursoId = validarId(idCurso);

    await verificarCursoPropio(cursoId, instructorId);

    const orden = await leccionRepository.obtenerSiguienteOrden(
        cursoId
    );

    return await leccionRepository.crear({

        titulo: datos.titulo,
        contenido: datos.contenido,
        videoUrl: datos.videoUrl || null,

        tipo: 'contenido',
        orden,
        notaMinima: null,
        cursoId

    });

};

// Editar una lección de contenido
export const editarLeccion = async (idLeccion, datos, instructorId) => {

    const leccionId = validarId(idLeccion);

    const leccion = await leccionRepository.buscarLeccionPorId(
        leccionId
    );

    if (!leccion) {
        throw new AppError('Leccion no encontrada', 404);
    }

    await verificarCursoPropio(leccion.cursoId, instructorId);

    if (leccion.tipo !== 'contenido') {
        throw new AppError(
            'Esta operacion solo permite editar lecciones de contenido',
            400
        );
    }

    const datosActualizados = { ...datos };

    if (datosActualizados.videoUrl === '') {
        datosActualizados.videoUrl = null;
    }

    return await leccionRepository.actualizar(
        leccion,
        datosActualizados
    );

};

// Eliminar una lección de contenido
export const eliminarLeccion = async (idLeccion, instructorId) => {

    const leccionId = validarId(idLeccion);

    const leccion = await leccionRepository.buscarLeccionPorId(
        leccionId
    );

    if (!leccion) {
        throw new AppError('Leccion no encontrada', 404);
    }

    const curso = await verificarCursoPropio(
        leccion.cursoId,
        instructorId
    );

    if (leccion.tipo !== 'contenido') {
        throw new AppError(
            'Esta operacion solo permite eliminar lecciones de contenido',
            400
        );
    }

    // Evitar eliminar una lección que ya tiene progreso registrado
    const progresos = await leccionRepository.contarProgresos(
        leccionId
    );

    if (progresos > 0) {
        throw new AppError(
            'No se puede eliminar una leccion con progreso registrado',
            409
        );
    }

    // Evitar dejar un curso publicado sin lecciones
    if (curso.estado === 'publicado') {

        const total = await leccionRepository.contarPorCurso(
            curso.id
        );

        if (total <= 1) {
            throw new AppError(
                'No se puede eliminar la ultima leccion de un curso publicado',
                409
            );
        }
    }

    await leccionRepository.eliminar(leccion);

    return {
        mensaje: 'Leccion eliminada correctamente'
    };

};

// Reordenar las lecciones de un curso
export const reordenarLecciones = async (
    idCurso,
    idsLecciones,
    instructorId
) => {

    // Validar el identificador del curso
    const cursoId = validarId(idCurso);

    // Verificar que el curso pertenezca al instructor
    await verificarCursoPropio(cursoId, instructorId);

    // Ejecutar los cambios dentro de una transaccion
    return await leccionRepository.ejecutarTransaccion(
        async (transaccion) => {

            // Consultar las lecciones actuales del curso
            const lecciones = await leccionRepository.listarPorCurso(
                cursoId,
                transaccion
            );

            // Obtener los identificadores actuales
            const idsActuales = new Set(
                lecciones.map((leccion) => leccion.id)
            );

            // Verificar que se enviaron todas las lecciones
            if (
                idsLecciones.length !== lecciones.length ||
                idsLecciones.some((id) => !idsActuales.has(id))
            ) {

                throw new AppError(
                    'Debes enviar todas las lecciones del curso sin repetirlas',
                    400
                );

            }

            // Asociar cada identificador con su leccion
            const leccionesPorId = new Map(
                lecciones.map((leccion) => [
                    leccion.id,
                    leccion
                ])
            );

            // Obtener el mayor orden actual
            const mayorOrden = Math.max(
                0,
                ...lecciones.map((leccion) => leccion.orden)
            );

            // Asignar posiciones temporales para evitar conflictos
            for (let i = 0; i < idsLecciones.length; i++) {

                const leccion = leccionesPorId.get(
                    idsLecciones[i]
                );

                await leccionRepository.actualizarOrden(
                    leccion,
                    mayorOrden + i + 1,
                    transaccion
                );

            }

            // Asignar el orden definitivo
            for (let i = 0; i < idsLecciones.length; i++) {

                const leccion = leccionesPorId.get(
                    idsLecciones[i]
                );

                await leccionRepository.actualizarOrden(
                    leccion,
                    i + 1,
                    transaccion
                );

            }

            // Devolver el nuevo orden
            return {

                mensaje: 'Lecciones reordenadas correctamente',

                lecciones: idsLecciones.map((id, indice) => ({
                    id,
                    orden: indice + 1
                }))

            };

        }
    );

};