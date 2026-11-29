import * as cuestionarioRepository from '../repositories/cuestionario.repository.js';

import AppError from '../utils/AppError.js';


// Validar identificadores
const validarId = (id) => {

    const numero = Number(id);

    if (!Number.isInteger(numero) || numero <= 0) {
        throw new AppError('ID invalido', 400);
    }

    return numero;

};


// Verificar que el curso pertenece al instructor
const verificarCursoPropio = async (cursoId, instructorId) => {

    const curso = await cuestionarioRepository.buscarCurso(cursoId);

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


// Verificar que la leccion sea un cuestionario propio
const verificarCuestionarioPropio = async (id, instructorId) => {

    const cuestionarioId = validarId(id);

    const cuestionario = await cuestionarioRepository.buscarCuestionario(
        cuestionarioId
    );

    if (!cuestionario) {
        throw new AppError('Cuestionario no encontrado', 404);
    }

    if (cuestionario.tipo !== 'cuestionario') {
        throw new AppError(
            'La leccion no es un cuestionario',
            400
        );
    }

    await verificarCursoPropio(
        cuestionario.cursoId,
        instructorId
    );

    return cuestionario;

};


// Crear un cuestionario dentro de un curso
export const crearCuestionario = async (
    idCurso,
    datos,
    instructorId
) => {

    const cursoId = validarId(idCurso);

    await verificarCursoPropio(cursoId, instructorId);

    // Obtener el siguiente orden disponible
    const orden = await cuestionarioRepository.obtenerSiguienteOrden(
        cursoId
    );

    // Guardar como una leccion de tipo cuestionario
    return await cuestionarioRepository.crearCuestionario({

        titulo: datos.titulo,
        tipo: 'cuestionario',
        contenido: null,
        videoUrl: null,
        orden,
        notaMinima: datos.notaMinima,
        cursoId

    });

};


// Agregar una pregunta a un cuestionario
export const crearPregunta = async (
    idCuestionario,
    datos,
    instructorId
) => {

    const cuestionario = await verificarCuestionarioPropio(
        idCuestionario,
        instructorId
    );

    return await cuestionarioRepository.crearPregunta({

        enunciado: datos.enunciado,
        opciones: datos.opciones,
        indiceCorrecto: datos.indiceCorrecto,
        leccionId: cuestionario.id

    });

};


// Listar las preguntas de un cuestionario
export const listarPreguntas = async (
    idCuestionario,
    instructorId
) => {

    const cuestionario = await verificarCuestionarioPropio(
        idCuestionario,
        instructorId
    );

    return await cuestionarioRepository.listarPreguntas(
        cuestionario.id
    );

};


// Editar una pregunta
export const editarPregunta = async (
    idPregunta,
    datos,
    instructorId
) => {

    const preguntaId = validarId(idPregunta);

    const pregunta = await cuestionarioRepository.buscarPregunta(
        preguntaId
    );

    if (!pregunta) {
        throw new AppError('Pregunta no encontrada', 404);
    }

    await verificarCuestionarioPropio(
        pregunta.leccionId,
        instructorId
    );

    // Comprobar que el indice siga siendo valido
    const opciones = datos.opciones ?? pregunta.opciones;

    const indiceCorrecto =
        datos.indiceCorrecto ?? pregunta.indiceCorrecto;

    if (
        !Array.isArray(opciones) ||
        indiceCorrecto < 0 ||
        indiceCorrecto >= opciones.length
    ) {
        throw new AppError(
            'El indice correcto no corresponde a las opciones',
            400
        );
    }

    return await cuestionarioRepository.actualizarPregunta(
        pregunta,
        datos
    );

};


// Eliminar una pregunta
export const eliminarPregunta = async (
    idPregunta,
    instructorId
) => {

    const preguntaId = validarId(idPregunta);

    const pregunta = await cuestionarioRepository.buscarPregunta(
        preguntaId
    );

    if (!pregunta) {
        throw new AppError('Pregunta no encontrada', 404);
    }

    await verificarCuestionarioPropio(
        pregunta.leccionId,
        instructorId
    );

    await cuestionarioRepository.eliminarPregunta(pregunta);

    return {
        mensaje: 'Pregunta eliminada correctamente'
    };

};