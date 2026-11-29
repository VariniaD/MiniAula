import { z } from 'zod';

// Validar las respuestas de un cuestionario
export const rendirCuestionarioSchema = z.object({

    respuestas: z.array(

        z.object({

            preguntaId: z.number()
                .int()
                .positive(),

            indiceOpcion: z.number()
                .int()
                .nonnegative()

        }).strict()

    )
    .min(1, 'Debes responder las preguntas del cuestionario')

    // No permitir respuestas repetidas para una misma pregunta
    .refine(
        (respuestas) => {

            const ids = respuestas.map(
                (respuesta) => respuesta.preguntaId
            );

            return new Set(ids).size === ids.length;

        },
        'No puedes responder dos veces la misma pregunta'
    )

}).strict();