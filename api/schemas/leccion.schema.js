import { z } from 'zod';

// Campos permitidos para una lección de contenido
const camposLeccion = {

    titulo: z
        .string()
        .trim()
        .min(1, 'El titulo es obligatorio'),

    contenido: z
        .string()
        .trim()
        .min(1, 'El contenido es obligatorio'),

    videoUrl: z
        .union([
            z.url('La URL del video no es valida'),
            z.literal('')
        ])
        .nullable()
        .optional()

};

// Validar los datos al crear una lección
export const crearLeccionSchema = z
    .object(camposLeccion)
    .strict();

// Validar los datos al editar una lección
export const editarLeccionSchema = z
    .object(camposLeccion)
    .partial()
    .strict()
    .refine(
        (datos) => Object.keys(datos).length > 0,
        'Debes proporcionar al menos un campo para actualizar'
    );