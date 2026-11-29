import * as intentoService from '../services/intento.service.js';


// Rendir un cuestionario
export const rendirCuestionario = async (req, res, next) => {

    try {

        const resultado = await intentoService.rendirCuestionario(
            req.params.id,
            req.body.respuestas,
            req.usuario.id
        );

        return res.status(200).json(resultado);

    } catch (error) {
        next(error);
    }

};