import {
    Curso,
    Leccion,
    Pregunta
} from '../models/index.js';


// Buscar un curso
export const buscarCurso = async (cursoId) => {

    return await Curso.findByPk(cursoId);

};


// Buscar un cuestionario
export const buscarCuestionario = async (leccionId) => {

    return await Leccion.findByPk(leccionId);

};


// Obtener el siguiente orden del curso
export const obtenerSiguienteOrden = async (cursoId) => {

    const ultimoOrden = await Leccion.max('orden', {
        where: { cursoId }
    });

    return (ultimoOrden ?? 0) + 1;

};


// Crear un cuestionario
export const crearCuestionario = async (datos) => {

    return await Leccion.create(datos);

};


// Crear una pregunta
export const crearPregunta = async (datos) => {

    return await Pregunta.create(datos);

};


// Buscar una pregunta
export const buscarPregunta = async (preguntaId) => {

    return await Pregunta.findByPk(preguntaId);

};


// Listar las preguntas de un cuestionario
export const listarPreguntas = async (leccionId) => {

    return await Pregunta.findAll({

        where: { leccionId },

        order: [
            ['id', 'ASC']
        ]

    });

};


// Actualizar una pregunta
export const actualizarPregunta = async (pregunta, datos) => {

    return await pregunta.update(datos);

};


// Eliminar una pregunta
export const eliminarPregunta = async (pregunta) => {

    return await pregunta.destroy();

};