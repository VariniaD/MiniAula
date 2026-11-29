import { z } from 'zod';

// Validar los datos para crear un cuestionario
export const crearCuestionarioSchema = z.object({

    titulo: z
        .string()
        .trim()
        .min(1, 'El titulo es obligatorio'),

    notaMinima: z
        .number()
        .int()
        .min(0)
        .max(100)

}).strict();