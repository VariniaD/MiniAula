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

// Validar el nuevo orden de las lecciones
export const reordenarLeccionesSchema = z
    .object({

        // Recibir los identificadores de las lecciones
        lecciones: z
            .array(
                z.number()
                    .int()
                    .positive()
            )
            .min(1, 'Debes enviar al menos una leccion')
            .refine(
                (ids) => new Set(ids).size === ids.length,
                'No se permiten lecciones repetidas'
            )

    })
    .strict();