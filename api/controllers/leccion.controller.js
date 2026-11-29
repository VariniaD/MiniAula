import * as leccionService from '../services/leccion.service.js';

// Crear una nueva lección
export const crearLeccion = async (req, res, next) => {

    try {

        const leccion = await leccionService.crearLeccion(
            req.params.id,
            req.body,
            req.usuario.id
        );

        return res.status(201).json(leccion);

    } catch (error) {

        next(error);

    }

};

// Editar una lección existente
export const editarLeccion = async (req, res, next) => {

    try {

        const leccion = await leccionService.editarLeccion(
            req.params.id,
            req.body,
            req.usuario.id
        );

        return res.status(200).json(leccion);

    } catch (error) {

        next(error);

    }

};

// Eliminar una lección
export const eliminarLeccion = async (req, res, next) => {

    try {

        const resultado = await leccionService.eliminarLeccion(
            req.params.id,
            req.usuario.id
        );

        return res.status(200).json(resultado);

    } catch (error) {

        next(error);

    }

};