import AppError from '../utils/AppError.js';

import * as cursoRepository from '../repositories/curso.repository.js';

import * as leccionRepository from '../repositories/leccion.repository.js';

import * as cuestionarioRepository from '../repositories/cuestionario.repository.js';

// Verificar que el curso pertenezca al instructor autenticado
const verificarPropiedadCurso = async (req, res, next) => {

    try {

        // Obtener el identificador del curso
        const cursoId = Number(req.params.id);

        // Buscar el curso en la base de datos
        const curso = await cursoRepository.buscarPorId(cursoId);

        // Verificar que el curso exista
        if (!curso) {
            throw new AppError('Curso no encontrado', 404);
        }

        // Verificar que el instructor sea el propietario
        if (curso.instructorId !== req.usuario.id) {
            throw new AppError(
                'No tienes permiso para modificar este curso',
                403
            );
        }

        // Permitir continuar con la operación
        next();

    } catch (error) {

        next(error);

    }

};

// Verificar que una leccion pertenezca a un curso del instructor
export const verificarPropiedadLeccion = async (req, res, next) => {

    try {

        // Buscar la leccion por su ID
        const leccionId = Number(req.params.id);

        const leccion = await leccionRepository.buscarLeccionPorId(leccionId);

        if (!leccion) {
            throw new AppError('Leccion no encontrada', 404);
        }

        // Buscar el curso al que pertenece la leccion
        const curso = await cursoRepository.buscarPorId(leccion.cursoId);

        if (!curso) {
            throw new AppError('Curso no encontrado', 404);
        }

        // Comprobar que el curso pertenezca al instructor
        if (curso.instructorId !== req.usuario.id) {
            throw new AppError(
                'No tienes permiso para modificar esta leccion',
                403
            );
        }

        next();

    } catch (error) {

        next(error);

    }

};

// Verificar que una pregunta pertenezca a un curso del instructor
export const verificarPropiedadPregunta = async (req, res, next) => {

    try {

        // Obtener el ID de la pregunta
        const preguntaId = Number(req.params.id);

        // Buscar la pregunta
        const pregunta = await cuestionarioRepository.buscarPregunta(preguntaId);

        if (!pregunta) {
            throw new AppError('Pregunta no encontrada', 404);
        }

        // Buscar el cuestionario al que pertenece
        const cuestionario = await leccionRepository.buscarLeccionPorId(
            pregunta.leccionId
        );

        if (!cuestionario) {
            throw new AppError('Cuestionario no encontrado', 404);
        }

        // Buscar el curso del cuestionario
        const curso = await cursoRepository.buscarPorId(
            cuestionario.cursoId
        );

        if (!curso) {
            throw new AppError('Curso no encontrado', 404);
        }

        // Comprobar que el instructor sea propietario
        if (curso.instructorId !== req.usuario.id) {
            throw new AppError(
                'No tienes permiso para modificar esta pregunta',
                403
            );
        }

        // Permitir continuar
        next();

    } catch (error) {

        next(error);

    }

};

export default verificarPropiedadCurso;