import { z } from 'zod';

// Validar el identificador recibido en la URL
export const idParamSchema = z.object({

    id: z.coerce
        .number()
        .int('El ID debe ser un numero entero')
        .positive('El ID debe ser mayor que cero')

}).strict();