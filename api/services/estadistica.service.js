import * as estadisticaRepository from '../repositories/estadistica.repository.js';

import AppError from '../utils/AppError.js';


// Calcular un promedio con dos decimales
const calcularPromedio = (valores) => {

    if (valores.length === 0) {
        return 0;
    }

    const suma = valores.reduce(
        (total, valor) => total + valor,
        0
    );

    return Math.round(
        (suma / valores.length) * 100
    ) / 100;

};


// Consultar el resumen estadistico de un curso
export const obtenerResumenCurso = async (
    idCurso,
    instructorId
) => {

    // Validar el identificador
    const cursoId = Number(idCurso);

    if (!Number.isSafeInteger(cursoId) || cursoId <= 0) {
        throw new AppError('ID de curso invalido', 400);
    }

    // Buscar el curso
    const curso = await estadisticaRepository.buscarCurso(
        cursoId
    );

    if (!curso) {
        throw new AppError('Curso no encontrado', 404);
    }

    // Verificar que pertenezca al instructor
    if (curso.instructorId !== instructorId) {

        throw new AppError(
            'No tienes permiso para consultar este curso',
            403
        );

    }

    // Obtener lecciones e inscripciones
    const lecciones = await estadisticaRepository.listarLecciones(
        cursoId
    );

    const inscripciones =
        await estadisticaRepository.listarInscripciones(
            cursoId
        );

    // Cantidad de estudiantes inscritos
    const inscritos = inscripciones.length;

    // Acumuladores
    const porcentajes = [];
    const notas = [];

    // Contar estudiantes detenidos por leccion
    const detenciones = new Map();

    for (const leccion of lecciones) {
        detenciones.set(leccion.id, 0);
    }

    // Revisar el avance de cada estudiante
    for (const inscripcion of inscripciones) {

        const progresoPorLeccion = new Map(

            inscripcion.progresos.map((progreso) => [
                progreso.leccionId,
                progreso
            ])

        );

        // Contar lecciones completadas
        const completadas = lecciones.filter((leccion) => {

            return progresoPorLeccion.get(
                leccion.id
            )?.completada === true;

        }).length;

        // Calcular porcentaje individual
        const porcentaje = lecciones.length > 0
            ? (completadas / lecciones.length) * 100
            : 0;

        porcentajes.push(porcentaje);

        // Obtener las calificaciones de cuestionarios
        for (const leccion of lecciones) {

            if (leccion.tipo !== 'cuestionario') {
                continue;
            }

            const progreso = progresoPorLeccion.get(
                leccion.id
            );

            if (
                progreso?.mejorNota !== null &&
                progreso?.mejorNota !== undefined
            ) {
                notas.push(progreso.mejorNota);
            }

        }

        // Buscar la primera leccion no completada
        const primeraPendiente = lecciones.find((leccion) => {

            return !progresoPorLeccion.get(
                leccion.id
            )?.completada;

        });

        // Registrar donde se detuvo el estudiante
        if (primeraPendiente) {

            const cantidad = detenciones.get(
                primeraPendiente.id
            );

            detenciones.set(
                primeraPendiente.id,
                cantidad + 1
            );

        }

    }

    // Identificar la leccion con mas estudiantes detenidos
    let leccionMayorDetencion = null;

    for (const leccion of lecciones) {

        const estudiantesDetenidos = detenciones.get(
            leccion.id
        );

        if (
            estudiantesDetenidos > 0 &&
            (
                !leccionMayorDetencion ||
                estudiantesDetenidos >
                leccionMayorDetencion.estudiantesDetenidos
            )
        ) {

            leccionMayorDetencion = {
                id: leccion.id,
                titulo: leccion.titulo,
                orden: leccion.orden,
                estudiantesDetenidos
            };

        }

    }

    // Devolver las estadisticas
    return {

        curso: {
            id: curso.id,
            titulo: curso.titulo,
            estado: curso.estado
        },

        inscritos,

        progresoPromedio: calcularPromedio(
            porcentajes
        ),

        notaPromedio: calcularPromedio(
            notas
        ),

        leccionMayorDetencion

    };

};