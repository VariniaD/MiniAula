import * as estadisticaService from '../services/estadistica.service.js';


// Consultar estadisticas de un curso del instructor
export const obtenerResumenCurso = async (req, res, next) => {

    try {

        const resultado =
            await estadisticaService.obtenerResumenCurso(
                req.params.id,
                req.usuario.id
            );

        return res.status(200).json(resultado);

    } catch (error) {
        next(error);
    }

};