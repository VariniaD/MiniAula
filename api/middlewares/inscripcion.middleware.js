import * as aprendizajeRepository from '../repositories/aprendizaje.repository.js';

import AppError from '../utils/AppError.js';


// Verificar que el estudiante este inscrito en el curso
// al que pertenece la leccion solicitada.
const verificarInscripcionLeccion = async (req, res, next) => {

    try {

        // Obtener y validar el ID de la leccion
        const leccionId = Number(req.params.id);

        if (!Number.isSafeInteger(leccionId) || leccionId <= 0) {
            throw new AppError('ID de leccion invalido', 400);
        }

        // Buscar la leccion en MySQL
        const leccion = await aprendizajeRepository.buscarLeccion(
            leccionId
        );

        if (!leccion) {
            throw new AppError('Leccion no encontrada', 404);
        }

        // Verificar que el estudiante este inscrito
        const inscripcion = await aprendizajeRepository.buscarInscripcion(
            req.usuario.id,
            leccion.cursoId
        );

        if (!inscripcion) {
            throw new AppError(
                'Debes estar inscrito para acceder a esta leccion',
                403
            );
        }

        // Permitir continuar con la solicitud
        next();

    } catch (error) {
        next(error);
    }

};

export default verificarInscripcionLeccion;