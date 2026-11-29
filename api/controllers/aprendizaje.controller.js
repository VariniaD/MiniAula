import * as aprendizajeService from '../services/aprendizaje.service.js';


// Consultar una leccion desbloqueada
export const obtenerLeccion = async (req, res, next) => {

    try {

        const resultado = await aprendizajeService.obtenerLeccion(
            req.params.id,
            req.usuario.id
        );

        return res.status(200).json(resultado);

    } catch (error) {
        next(error);
    }

};


// Marcar una leccion como completada
export const completarLeccion = async (req, res, next) => {

    try {

        const resultado = await aprendizajeService.completarLeccion(
            req.params.id,
            req.usuario.id
        );

        return res.status(200).json(resultado);

    } catch (error) {
        next(error);
    }

};