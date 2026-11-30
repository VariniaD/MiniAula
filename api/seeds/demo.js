import sequelize from '../config/database.js';

import { Usuario, Curso, Leccion, Pregunta } from '../models/index.js';

import { hashearPassword } from '../utils/password.utils.js';


// Usuarios necesarios para la demostracion
const usuariosDemo = [
    {
        nombre: 'Instructor Demo 1',
        email: 'instructor.demo1@example.com',
        rol: 'instructor'
    },
    {
        nombre: 'Instructor Demo 2',
        email: 'instructor.demo2@example.com',
        rol: 'instructor'
    },
    {
        nombre: 'Estudiante Demo 1',
        email: 'estudiante.demo1@example.com',
        rol: 'estudiante'
    },
    {
        nombre: 'Estudiante Demo 2',
        email: 'estudiante.demo2@example.com',
        rol: 'estudiante'
    },
    {
        nombre: 'Estudiante Demo 3',
        email: 'estudiante.demo3@example.com',
        rol: 'estudiante'
    }
];

// Cursos de demostracion
const cursosDemo = [
    {
        titulo: 'DEMO - Microsoft Excel',
        descripcion: 'Aprende a utilizar Excel desde cero.',
        categoria: 'Ofimatica',
        nivel: 'basico',
        instructorEmail: 'instructor.demo1@example.com',

        temas: [
            'Introduccion a Excel',
            'Filas, columnas y celdas',
            'Formulas basicas',
            'Funciones SUMA y PROMEDIO'
        ],

        preguntas: [
            {
                enunciado: 'Con que simbolo comienza una formula?',
                opciones: ['=', '+', '-', '*'],
                indiceCorrecto: 0
            },
            {
                enunciado: 'Que funcion permite sumar valores?',
                opciones: ['SI', 'SUMA', 'CONTAR', 'MAX'],
                indiceCorrecto: 1
            }
        ]
    },

    {
        titulo: 'DEMO - Fundamentos de Programacion',
        descripcion: 'Conoce los conceptos basicos de programacion.',
        categoria: 'Tecnologia',
        nivel: 'basico',
        instructorEmail: 'instructor.demo1@example.com',

        temas: [
            'Introduccion a la programacion',
            'Variables y tipos de datos',
            'Condicionales',
            'Estructuras repetitivas'
        ],

        preguntas: [
            {
                enunciado: 'Que es una variable?',
                opciones: [
                    'Un dato que puede cambiar',
                    'Un error',
                    'Un archivo',
                    'Una imagen'
                ],
                indiceCorrecto: 0
            },
            {
                enunciado: 'Que estructura permite repetir instrucciones?',
                opciones: [
                    'Condicional',
                    'Bucle',
                    'Comentario',
                    'Cadena'
                ],
                indiceCorrecto: 1
            }
        ]
    },

    {
        titulo: 'DEMO - Bases de Datos',
        descripcion: 'Aprende los fundamentos de las bases de datos.',
        categoria: 'Tecnologia',
        nivel: 'basico',
        instructorEmail: 'instructor.demo2@example.com',

        temas: [
            'Introduccion a las bases de datos',
            'Tablas y registros',
            'Claves primarias y foraneas',
            'Consultas SQL basicas'
        ],

        preguntas: [
            {
                enunciado: 'Que instruccion permite consultar datos?',
                opciones: [
                    'UPDATE',
                    'DELETE',
                    'SELECT',
                    'INSERT'
                ],
                indiceCorrecto: 2
            },
            {
                enunciado: 'Que es una clave primaria?',
                opciones: [
                    'Un identificador unico',
                    'Una contrasena',
                    'Una tabla',
                    'Un reporte'
                ],
                indiceCorrecto: 0
            }
        ]
    },
    {
        titulo: 'DEMO - Introduccion a HTML y CSS',
        descripcion: 'Aprende a crear y dar estilo a paginas web.',
        categoria: 'Tecnologia',
        nivel: 'basico',
        instructorEmail: 'instructor.demo1@example.com',

        temas: [
            'Introduccion al desarrollo web',
            'Estructura basica de HTML',
            'Etiquetas y elementos HTML',
            'Introduccion a CSS'
        ],

        preguntas: [
            {
                enunciado: 'Que lenguaje define la estructura de una pagina web?',
                opciones: [
                    'HTML',
                    'CSS',
                    'SQL',
                    'Python'
                ],
                indiceCorrecto: 0
            },
            {
                enunciado: 'Que propiedad CSS cambia el color del texto?',
                opciones: [
                    'font-size',
                    'color',
                    'margin',
                    'display'
                ],
                indiceCorrecto: 1
            }
        ]
    },

    {
        titulo: 'DEMO - Analisis de Datos',
        descripcion: 'Aprende los conceptos basicos del analisis de datos.',
        categoria: 'Ofimatica',
        nivel: 'basico',
        instructorEmail: 'instructor.demo1@example.com',

        temas: [
            'Introduccion al analisis de datos',
            'Tipos de datos',
            'Limpieza y organizacion de datos',
            'Tablas y graficos'
        ],

        preguntas: [
            {
                enunciado: 'Que representa una fila en una tabla de datos?',
                opciones: [
                    'Un registro',
                    'Una funcion',
                    'Una hoja',
                    'Un grafico'
                ],
                indiceCorrecto: 0
            },
            {
                enunciado: 'Que herramienta permite resumir grandes cantidades de datos?',
                opciones: [
                    'Tabla dinamica',
                    'Barra de tareas',
                    'Bloc de notas',
                    'Explorador de archivos'
                ],
                indiceCorrecto: 0
            }
        ]
    },

    {
        titulo: 'DEMO - Seguridad Informatica',
        descripcion: 'Conoce los principios basicos de la seguridad informatica.',
        categoria: 'Tecnologia',
        nivel: 'basico',
        instructorEmail: 'instructor.demo2@example.com',

        temas: [
            'Introduccion a la seguridad informatica',
            'Amenazas y vulnerabilidades',
            'Contrasenas y autenticacion',
            'Buenas practicas de seguridad'
        ],

        preguntas: [
            {
                enunciado: 'Que es phishing?',
                opciones: [
                    'Un intento de engaño para robar datos',
                    'Una copia de seguridad',
                    'Una actualizacion del sistema',
                    'Un programa antivirus'
                ],
                indiceCorrecto: 0
            },
            {
                enunciado: 'Cual es una buena practica de seguridad?',
                opciones: [
                    'Compartir contrasenas',
                    'Utilizar contrasenas seguras',
                    'Desactivar actualizaciones',
                    'Abrir enlaces desconocidos'
                ],
                indiceCorrecto: 1
            }
        ]
    }

];

// Crear los datos de demostracion
const ejecutarSeed = async () => {

    // La contrasena se recibe desde una variable de entorno
    const password = process.env.SEED_DEMO_PASSWORD;

    if (!password || password.length < 8) {
        throw new Error(
            'Configura SEED_DEMO_PASSWORD con al menos 8 caracteres'
        );
    }

    // Proteger las contrasenas antes de guardarlas
    const passwordHash = await hashearPassword(password);

    // Ejecutar todo dentro de una transaccion
    await sequelize.transaction(async (transaccion) => {

        const usuariosCreados = new Map();

        // 1. Crear usuarios
        for (const datos of usuariosDemo) {

            const [usuario] = await Usuario.findOrCreate({

                where: {
                    email: datos.email
                },

                defaults: {
                    ...datos,
                    passwordHash
                },

                transaction: transaccion
            });

            usuariosCreados.set(
                usuario.email,
                usuario
            );
        }

        // 2. Crear cursos
        for (const datosCurso of cursosDemo) {

            const instructor = usuariosCreados.get(
                datosCurso.instructorEmail
            );

            const [curso] = await Curso.findOrCreate({

                where: {
                    titulo: datosCurso.titulo,
                    instructorId: instructor.id
                },

                defaults: {
                    titulo: datosCurso.titulo,
                    descripcion: datosCurso.descripcion,
                    categoria: datosCurso.categoria,
                    nivel: datosCurso.nivel,
                    estado: 'borrador',
                    instructorId: instructor.id
                },

                transaction: transaccion
            });

            // 3. Crear cuatro lecciones de contenido
            for (let i = 0; i < datosCurso.temas.length; i++) {

                const titulo = datosCurso.temas[i];

                await Leccion.findOrCreate({

                    where: {
                        cursoId: curso.id,
                        orden: i + 1
                    },

                    defaults: {
                        titulo,
                        tipo: 'contenido',
                        contenido: `En esta leccion aprenderemos sobre ${titulo}. Realiza los ejercicios correspondientes.`,
                        videoUrl: null,
                        notaMinima: null,
                        orden: i + 1,
                        cursoId: curso.id
                    },

                    transaction: transaccion
                });
            }

            // 4. Crear el cuestionario final
            const [cuestionario] = await Leccion.findOrCreate({

                where: {
                    cursoId: curso.id,
                    orden: 5
                },

                defaults: {
                    titulo: 'Evaluacion final',
                    tipo: 'cuestionario',
                    contenido: null,
                    videoUrl: null,
                    orden: 5,
                    notaMinima: 70,
                    cursoId: curso.id
                },

                transaction: transaccion
            });

            // Evitar agregar preguntas a una leccion incorrecta
            if (cuestionario.tipo !== 'cuestionario') {
                throw new Error(
                    `La quinta leccion de ${curso.titulo} no es un cuestionario`
                );
            }

            // 5. Crear las preguntas del cuestionario
            for (const datosPregunta of datosCurso.preguntas) {

                await Pregunta.findOrCreate({

                    where: {
                        leccionId: cuestionario.id,
                        enunciado: datosPregunta.enunciado
                    },

                    defaults: {
                        enunciado: datosPregunta.enunciado,
                        opciones: datosPregunta.opciones,
                        indiceCorrecto: datosPregunta.indiceCorrecto,
                        leccionId: cuestionario.id
                    },

                    transaction: transaccion
                });
            }

            // 6. Publicar el curso
            if (curso.estado !== 'publicado') {

                await curso.update(
                    { estado: 'publicado' },
                    { transaction: transaccion }
                );
            }
        }
    });

    console.log('Seed de demostracion ejecutado correctamente');
    console.log('Usuarios: 2 instructores y 3 estudiantes');
    console.log(`Cursos configurados en el seed: ${cursosDemo.length}`);
    console.log('Lecciones: 5 por curso');
    console.log('Cuestionarios: 1 por curso');
};


// Ejecutar y cerrar la conexion
try {

    await ejecutarSeed();

} catch (error) {

    console.error('Error al ejecutar el seed:', error.message);

    process.exitCode = 1;

} finally {

    await sequelize.close();

}