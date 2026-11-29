import * as cursoRepository from '../repositories/curso.repository.js';
import * as inscripcionRepository from '../repositories/inscripcion.repository.js';
import AppError from '../utils/AppError.js';

// Calcular el avance de una inscripción a partir de Progreso y Leccion
const calcularAvance = (lecciones = [], progresos = []) => {

    const totalLecciones = lecciones.length;

    if (totalLecciones === 0) {
        return {
            totalLecciones: 0,
            leccionesCompletadas: 0,
            porcentajeAvance: 0
        };
    }

    const leccionesValidas = new Set(lecciones.map((leccion) => leccion.id));

    const leccionesCompletadas = progresos.filter(
        (progreso) => progreso.completada && leccionesValidas.has(progreso.leccionId)
    ).length;

    const porcentajeAvance = Math.round((leccionesCompletadas / totalLecciones) * 100);

    return {
        totalLecciones,
        leccionesCompletadas,
        porcentajeAvance
    };
};

// Inscribir a un estudiante en un curso publicado sin duplicados (MA-27)
export const inscribirse = async (idCurso, estudianteId) => {

    const cursoId = Number(idCurso);

    if (!Number.isInteger(cursoId) || cursoId <= 0) {
        throw new AppError('ID de curso invalido', 400);
    }

    // Verificar que el curso exista y esté publicado
    const curso = await cursoRepository.buscarPorId(cursoId);

    if (!curso || curso.estado !== 'publicado') {
        throw new AppError('Curso no encontrado o no publicado', 404);
    }

    // RN-04: un estudiante no puede inscribirse dos veces en el mismo curso
    const inscripcionExistente = await inscripcionRepository.buscarPorEstudianteYCurso(
        estudianteId,
        cursoId
    );

    if (inscripcionExistente) {
        throw new AppError('Ya estás inscrito en este curso', 409);
    }

    const nuevaInscripcion = await inscripcionRepository.crear({
        estudianteId,
        cursoId
    });

    return {
        id: nuevaInscripcion.id,
        estudianteId: nuevaInscripcion.estudianteId,
        cursoId: nuevaInscripcion.cursoId,
        fechaInscripcion: nuevaInscripcion.fechaInscripcion,
        completado: nuevaInscripcion.completado
    };
};

// Listar las inscripciones del estudiante autenticado con su avance (MA-28)
export const listarMisInscripciones = async (estudianteId) => {

    const inscripciones = await inscripcionRepository.listarPorEstudiante(estudianteId);

    return inscripciones.map((inscripcion) => {

        const curso = inscripcion.curso;
        const lecciones = Array.isArray(curso?.lecciones) ? curso.lecciones : [];
        const progresos = Array.isArray(inscripcion.progresos) ? inscripcion.progresos : [];

        return {
            id: inscripcion.id,
            fechaInscripcion: inscripcion.fechaInscripcion,
            completado: inscripcion.completado,
            curso: curso
                ? {
                    id: curso.id,
                    titulo: curso.titulo,
                    descripcion: curso.descripcion,
                    categoria: curso.categoria,
                    nivel: curso.nivel,
                    estado: curso.estado,
                    instructor: curso.instructor
                        ? {
                            id: curso.instructor.id,
                            nombre: curso.instructor.nombre
                        }
                        : null
                }
                : null,
            progreso: calcularAvance(lecciones, progresos)
        };
    });
};

// Consultar el progreso individual de un curso
export const obtenerProgresoCurso = async (
    idCurso,
    estudianteId
) => {

    // Validar el identificador del curso
    const cursoId = Number(idCurso);

    if (!Number.isSafeInteger(cursoId) || cursoId <= 0) {
        throw new AppError('ID de curso invalido', 400);
    }

    // Comprobar que el curso exista
    const curso = await cursoRepository.buscarPorId(cursoId);

    if (!curso) {
        throw new AppError('Curso no encontrado', 404);
    }

    // Buscar la inscripcion del estudiante autenticado
    const inscripcion =
        await inscripcionRepository.buscarProgresoPorCurso(
            estudianteId,
            cursoId
        );

    if (!inscripcion) {
        throw new AppError(
            'Debes estar inscrito para consultar este progreso',
            403
        );
    }

    // Ordenar las lecciones
    const lecciones = [
        ...(inscripcion.curso.lecciones || [])
    ].sort((a, b) => {

        return a.orden - b.orden || a.id - b.id;

    });

    // Obtener los registros de progreso
    const progresos = inscripcion.progresos || [];

    // Reutilizar el calculo existente de MA-28
    const resumen = calcularAvance(
        lecciones,
        progresos
    );

    // Relacionar cada leccion con su progreso
    const progresoPorLeccion = new Map(

        progresos.map((progreso) => [
            progreso.leccionId,
            progreso
        ])

    );

    // Preparar el detalle de cada leccion
    const detalleLecciones = lecciones.map((leccion) => {

        const progreso = progresoPorLeccion.get(
            leccion.id
        );

        return {

            id: leccion.id,
            titulo: leccion.titulo,
            tipo: leccion.tipo,
            orden: leccion.orden,

            completada: progreso?.completada ?? false,

            intentos: leccion.tipo === 'cuestionario'
                ? (progreso?.intentos ?? 0)
                : null,

            mejorNota: leccion.tipo === 'cuestionario'
                ? (progreso?.mejorNota ?? null)
                : null,

            notaMinima: leccion.tipo === 'cuestionario'
                ? leccion.notaMinima
                : null

        };

    });

    return {

        curso: {
            id: curso.id,
            titulo: curso.titulo
        },

        inscripcion: {
            id: inscripcion.id,
            completado: inscripcion.completado
        },

        progreso: resumen,

        lecciones: detalleLecciones

    };

};

