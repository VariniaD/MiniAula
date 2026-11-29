import { z } from 'zod';

// Campos de una pregunta
const camposPregunta = {

    enunciado: z
        .string()
        .trim()
        .min(1, 'El enunciado es obligatorio'),

    opciones: z
        .array(
            z.string()
                .trim()
                .min(1, 'Las opciones no pueden estar vacias')
        )
        .min(2, 'Debe tener al menos dos opciones')
        .max(6, 'No puede tener mas de seis opciones'),

    indiceCorrecto: z
        .number()
        .int()
        .min(0, 'El indice debe ser positivo o cero')

};

// Crear una pregunta
export const crearPreguntaSchema = z
    .object(camposPregunta)
    .strict()
    .refine(
        (datos) => datos.indiceCorrecto < datos.opciones.length,
        {
            message: 'El indice correcto debe corresponder a una opcion',
            path: ['indiceCorrecto']
        }
    );

// Editar una pregunta
export const editarPreguntaSchema = z
    .object(camposPregunta)
    .partial()
    .strict()
    .refine(
        (datos) => Object.keys(datos).length > 0,
        'Debes proporcionar al menos un campo para actualizar'
    );