import { Op } from 'sequelize';
import { Curso, Leccion, Pregunta, Inscripcion, Usuario } from '../models/index.js';

// Guardar un curso en la base de datos
export const crear = async (datos) => {
    return await Curso.create(datos);
};

// Buscar un curso por su ID
export const buscarPorId = async (id) => {
    return await Curso.findByPk(id);
};

// Actualizar los datos de un curso
export const actualizar = async (curso, datos) => {
    return await curso.update(datos);
};

// Listar cursos publicados con búsqueda, filtro por categoría y paginación
export const listarPublicados = async ({ q, categoria, page, limit }) => {

    const where = { estado: 'publicado' };

    if (q) {
        where.titulo = { [Op.like]: `%${q}%` };
    }

    if (categoria) {
        where.categoria = categoria;
    }

    return await Curso.findAndCountAll({
        where,
        include: [
            {
                model: Usuario,
                as: 'instructor',
                attributes: ['id', 'nombre']
            },
            {
                model: Leccion,
                as: 'lecciones',
                attributes: ['id']
            }
        ],
        order: [
            ['creadoEn', 'DESC'],
            ['id', 'DESC']
        ],
        limit,
        offset: (page - 1) * limit,
        distinct: true
    });
};

// Buscar un curso publicado con su temario ordenado (sin contenido ni preguntas)
export const buscarPublicadoConTemario = async (id) => {
    return await Curso.findOne({
        where: {
            id,
            estado: 'publicado'
        },
        include: [
            {
                model: Usuario,
                as: 'instructor',
                attributes: ['id', 'nombre']
            },
            {
                model: Leccion,
                as: 'lecciones',
                attributes: ['id', 'titulo', 'tipo', 'orden']
            }
        ],
        order: [
            [{ model: Leccion, as: 'lecciones' }, 'orden', 'ASC']
        ]
    });
};
// Listar únicamente los cursos de un instructor
export const listarPorInstructor = async (
    instructorId,
    pagina,
    limite,
    estado
) => {

    // Filtrar por el instructor autenticado
    const where = {
        instructorId
    };

    // Aplicar filtro de estado si fue enviado
    if (estado) {
        where.estado = estado;
    }

    // Calcular desde qué registro comenzamos
    const offset = (pagina - 1) * limite;

    // Consultar los cursos utilizando Sequelize
    return await Curso.findAndCountAll({
        where,
        limit: limite,
        offset,
        order: [
            ['creadoEn', 'DESC'],
            ['id', 'DESC']
        ]
    });

};

// Contar las lecciones de un curso
export const contarLecciones = async (cursoId) => {

    return await Leccion.count({
        where: { cursoId }
    });

};

// Ejecutar operaciones dentro de una transaccion
export const ejecutarTransaccion = async (operacion) => {

    return await Curso.sequelize.transaction(operacion);

};


// Buscar un curso bloqueando su registro durante la transaccion
export const buscarCursoBloqueado = async (cursoId, transaccion) => {

    return await Curso.findByPk(cursoId, {

        transaction: transaccion,

        lock: transaccion.LOCK.UPDATE

    });

};


// Contar las inscripciones existentes en un curso
export const contarInscripciones = async (cursoId, transaccion) => {

    return await Inscripcion.count({

        where: { cursoId },

        transaction: transaccion

    });

};


// Eliminar las preguntas, lecciones y curso
export const eliminarCursoConContenido = async (
    cursoId,
    transaccion
) => {

    // Buscar las lecciones asociadas al curso
    const lecciones = await Leccion.findAll({

        where: { cursoId },

        attributes: ['id'],

        transaction: transaccion

    });

    // Obtener sus identificadores
    const idsLecciones = lecciones.map(
        (leccion) => leccion.id
    );

    // Eliminar primero las preguntas de esas lecciones
    if (idsLecciones.length > 0) {

        await Pregunta.destroy({

            where: {
                leccionId: {
                    [Op.in]: idsLecciones
                }
            },

            transaction: transaccion

        });

    }

    // Eliminar las lecciones del curso
    await Leccion.destroy({

        where: { cursoId },

        transaction: transaccion

    });

    // Eliminar finalmente el curso
    return await Curso.destroy({

        where: { id: cursoId },

        transaction: transaccion

    });

};

// Buscar un curso con sus lecciones completas
export const buscarPorIdConLecciones = async (cursoId) => {

    return await Curso.findByPk(cursoId, {

        include: [
            {
                model: Leccion,
                as: 'lecciones',

                attributes: [
                    'id',
                    'titulo',
                    'tipo',
                    'contenido',
                    'videoUrl',
                    'orden',
                    'notaMinima'
                ]
            }
        ],

        order: [
            [
                { model: Leccion, as: 'lecciones' },
                'orden',
                'ASC'
            ]
        ]

    });

};