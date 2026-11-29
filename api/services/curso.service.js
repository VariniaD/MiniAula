import * as cursoRepository from '../repositories/curso.repository.js';
import AppError from '../utils/AppError.js';

// Crear un nuevo curso
export const crearCurso = async (datos, instructorId) => {

    // Todos los cursos nuevos comienzan como borrador
    const nuevoCurso = await cursoRepository.crear({
        ...datos,
        instructorId,
        estado: 'borrador'
    });

    return nuevoCurso;
};

// Editar un curso existente
export const editarCurso = async (id, datos, instructorId) => {

    // Verificar que el ID sea válido
    const cursoId = Number(id);

    if (!Number.isInteger(cursoId) || cursoId <= 0) {
        throw new AppError('ID de curso invalido', 400);
    }

    // Buscar el curso en la base de datos
    const curso = await cursoRepository.buscarPorId(cursoId);

    // Comprobar que exista
    if (!curso) {
        throw new AppError('Curso no encontrado', 404);
    }

    // Verificar que pertenezca al instructor
    if (curso.instructorId !== instructorId) {
        throw new AppError(
            'No tienes permiso para editar este curso',
            403
        );
    }

    // Actualizar únicamente los campos permitidos
    const cursoActualizado = await cursoRepository.actualizar(
        curso,
        datos
    );

    return cursoActualizado;
};

// Formatear los datos públicos del instructor
const formatearInstructor = (instructor) => (
    instructor
        ? { id: instructor.id, nombre: instructor.nombre }
        : null
);

// Consultar el catálogo público de cursos publicados 
export const listarCatalogo = async ({ q, categoria, page = 1, limit = 10 }) => {

    const { rows, count } = await cursoRepository.listarPublicados({
        q,
        categoria,
        page,
        limit
    });

    const datos = rows.map((curso) => ({
        id: curso.id,
        titulo: curso.titulo,
        descripcion: curso.descripcion,
        categoria: curso.categoria,
        nivel: curso.nivel,
        estado: curso.estado,
        creadoEn: curso.creadoEn,
        instructor: formatearInstructor(curso.instructor),
        totalLecciones: Array.isArray(curso.lecciones) ? curso.lecciones.length : 0
    }));

    return {
        datos,
        paginacion: {
            pagina: page,
            limite: limit,
            total: count,
            totalPaginas: count === 0 ? 0 : Math.ceil(count / limit)
        }
    };
};

// Consultar el detalle público de un curso publicado y su temario 
export const obtenerDetallePublico = async (id) => {

    const cursoId = Number(id);

    if (!Number.isInteger(cursoId) || cursoId <= 0) {
        throw new AppError('ID de curso invalido', 400);
    }

    const curso = await cursoRepository.buscarPublicadoConTemario(cursoId);

    if (!curso) {
        throw new AppError('Curso no encontrado', 404);
    }

    const lecciones = Array.isArray(curso.lecciones)
        ? [...curso.lecciones]
            .sort((a, b) => a.orden - b.orden)
            .map((leccion) => ({
                id: leccion.id,
                titulo: leccion.titulo,
                tipo: leccion.tipo,
                orden: leccion.orden
            }))
        : [];

    return {
        id: curso.id,
        titulo: curso.titulo,
        descripcion: curso.descripcion,
        categoria: curso.categoria,
        nivel: curso.nivel,
        estado: curso.estado,
        creadoEn: curso.creadoEn,
        instructor: formatearInstructor(curso.instructor),
        lecciones
    };

};
// Obtener los cursos del instructor autenticado
export const listarCursosInstructor = async (
    instructorId,
    filtros
) => {

    const { page, limit, estado } = filtros;

    // Consultar los cursos y contar los resultados
    const resultado = await cursoRepository.listarPorInstructor(
        instructorId,
        page,
        limit,
        estado
    );

    // Calcular el número total de páginas
    const totalPaginas = Math.ceil(resultado.count / limit);

    // Preparar la respuesta
    return {
        datos: resultado.rows,

        paginacion: {
            pagina: page,
            limite: limit,
            total: resultado.count,
            totalPaginas
        }
    };

};

// Publicar o archivar un curso
export const cambiarEstadoCurso = async (
    id,
    datos,
    instructorId
) => {

    // Validar el ID
    const cursoId = Number(id);

    if (!Number.isInteger(cursoId) || cursoId <= 0) {
        throw new AppError('ID de curso invalido', 400);
    }

    // Buscar el curso
    const curso = await cursoRepository.buscarPorId(cursoId);

    if (!curso) {
        throw new AppError('Curso no encontrado', 404);
    }

    // Verificar que pertenezca al instructor
    if (curso.instructorId !== instructorId) {
        throw new AppError(
            'No tienes permiso para modificar este curso',
            403
        );
    }

    // Validar que tenga lecciones antes de publicarlo
    if (datos.estado === 'publicado') {

        const totalLecciones =
            await cursoRepository.contarLecciones(cursoId);

        if (totalLecciones === 0) {
            throw new AppError(
                'No se puede publicar un curso sin lecciones',
                409
            );
        }

    }

    // Actualizar el estado del curso
    return await cursoRepository.actualizar(
        curso,
        { estado: datos.estado }
    );

};

// Eliminar un curso sin estudiantes inscritos
export const eliminarCurso = async (id, instructorId) => {

    // Validar el identificador
    const cursoId = Number(id);

    if (!Number.isSafeInteger(cursoId) || cursoId <= 0) {

        throw new AppError(
            'ID de curso invalido',
            400
        );

    }

    // Ejecutar dentro de una transaccion
    return await cursoRepository.ejecutarTransaccion(
        async (transaccion) => {

            // Buscar el curso
            const curso = await cursoRepository.buscarCursoBloqueado(
                cursoId,
                transaccion
            );

            if (!curso) {

                throw new AppError(
                    'Curso no encontrado',
                    404
                );

            }

            // Verificar que pertenezca al instructor
            if (curso.instructorId !== instructorId) {

                throw new AppError(
                    'No tienes permiso para eliminar este curso',
                    403
                );

            }

            // Verificar estudiantes inscritos
            const totalInscritos =
                await cursoRepository.contarInscripciones(
                    cursoId,
                    transaccion
                );

            // No eliminar cursos con estudiantes inscritos
            if (totalInscritos > 0) {

                throw new AppError(
                    'No se puede eliminar un curso con estudiantes inscritos. Debes archivarlo.',
                    409
                );

            }

            // Eliminar el curso con sus dependencias
            const eliminados =
                await cursoRepository.eliminarCursoConContenido(
                    cursoId,
                    transaccion
                );

            if (eliminados !== 1) {

                throw new AppError(
                    'No se pudo eliminar el curso',
                    409
                );

            }

            return {
                mensaje: 'Curso eliminado correctamente'
            };

        }
    );

};

// Consultar un curso completo para su instructor
export const obtenerCursoInstructor = async (
    id,
    instructorId
) => {

    const cursoId = Number(id);

    // Validar identificador
    if (!Number.isSafeInteger(cursoId) || cursoId <= 0) {
        throw new AppError('ID de curso invalido', 400);
    }

    // Consultar el curso y sus lecciones
    const curso = await cursoRepository.buscarPorIdConLecciones(
        cursoId
    );

    if (!curso) {
        throw new AppError('Curso no encontrado', 404);
    }

    // Verificar que pertenezca al instructor autenticado
    if (curso.instructorId !== instructorId) {

        throw new AppError(
            'No tienes permiso para consultar este curso',
            403
        );

    }

    // Devolver los datos necesarios para el editor
    return {
        id: curso.id,
        titulo: curso.titulo,
        descripcion: curso.descripcion,
        categoria: curso.categoria,
        nivel: curso.nivel,
        estado: curso.estado,
        instructorId: curso.instructorId,
        creadoEn: curso.creadoEn,

        lecciones: curso.lecciones.map((leccion) => ({
            id: leccion.id,
            titulo: leccion.titulo,
            tipo: leccion.tipo,
            contenido: leccion.contenido,
            videoUrl: leccion.videoUrl,
            orden: leccion.orden,
            notaMinima: leccion.notaMinima
        }))
    };

};