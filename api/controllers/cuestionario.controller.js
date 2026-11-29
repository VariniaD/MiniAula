import * as cuestionarioService from '../services/cuestionario.service.js';


// Crear un cuestionario
export const crearCuestionario = async (req, res, next) => {

    try {

        const cuestionario = await cuestionarioService.crearCuestionario(
            req.params.id,
            req.body,
            req.usuario.id
        );

        return res.status(201).json(cuestionario);

    } catch (error) {
        next(error);
    }

};


// Crear una pregunta
export const crearPregunta = async (req, res, next) => {

    try {

        const pregunta = await cuestionarioService.crearPregunta(
            req.params.id,
            req.body,
            req.usuario.id
        );

        return res.status(201).json(pregunta);

    } catch (error) {
        next(error);
    }

};


// Listar preguntas
export const listarPreguntas = async (req, res, next) => {

    try {

        const preguntas = await cuestionarioService.listarPreguntas(
            req.params.id,
            req.usuario.id
        );

        return res.status(200).json(preguntas);

    } catch (error) {
        next(error);
    }

};


// Editar una pregunta
export const editarPregunta = async (req, res, next) => {

    try {

        const pregunta = await cuestionarioService.editarPregunta(
            req.params.id,
            req.body,
            req.usuario.id
        );

        return res.status(200).json(pregunta);

    } catch (error) {
        next(error);
    }

};


// Eliminar una pregunta
export const eliminarPregunta = async (req, res, next) => {

    try {

        const resultado = await cuestionarioService.eliminarPregunta(
            req.params.id,
            req.usuario.id
        );

        return res.status(200).json(resultado);

    } catch (error) {
        next(error);
    }

};