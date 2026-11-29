import { Curso, Leccion, Progreso } from '../models/index.js';

// Buscar un curso por su ID
export const buscarCursoPorId = async (id) => {

    return await Curso.findByPk(id);

};

// Buscar una lección por su ID
export const buscarLeccionPorId = async (id) => {

    return await Leccion.findByPk(id);

};

// Obtener el siguiente orden disponible del curso
export const obtenerSiguienteOrden = async (cursoId) => {

    const ultimoOrden = await Leccion.max('orden', {
        where: { cursoId }
    });

    return (ultimoOrden ?? 0) + 1;

};

// Crear una nueva lección
export const crear = async (datos) => {

    return await Leccion.create(datos);

};

// Actualizar una lección existente
export const actualizar = async (leccion, datos) => {

    return await leccion.update(datos);

};

// Eliminar una lección
export const eliminar = async (leccion) => {

    return await leccion.destroy();

};

// Verificar si la lección tiene registros de progreso
export const contarProgresos = async (leccionId) => {

    return await Progreso.count({
        where: { leccionId }
    });

};

// Contar las lecciones existentes de un curso
export const contarPorCurso = async (cursoId) => {

    return await Leccion.count({
        where: { cursoId }
    });

};