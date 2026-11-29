import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Globe,
  HelpCircle,
  Loader2,
  PencilLine,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  cambiarEstadoCursoRequest,
  crearCuestionarioRequest,
  crearLeccionRequest,
  crearPreguntaRequest,
  editarCursoRequest,
  editarLeccionRequest,
  editarPreguntaRequest,
  eliminarLeccionRequest,
  eliminarPreguntaRequest,
  getApiErrorDetails,
  getApiErrorMessage,
  getCursoDetalleRequest,
  getInstructorCursosRequest,
  getPreguntasCuestionarioRequest,
  reordenarLeccionesRequest,
} from '../services/api';

const NIVELES = ['Básico', 'Intermedio', 'Avanzado'];

const BADGE_ESTADO = {
  borrador: 'bg-amber-50 text-amber-700 border-amber-200',
  publicado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  archivado: 'bg-slate-100 text-slate-600 border-slate-200',
};

const inputClass = (hasError) =>
  `mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-100'
  }`;

function cacheKeyLecciones(cursoId) {
  return `miniaula_instructor_lecciones_${cursoId}`;
}

function leerLeccionesCache(cursoId) {
  try {
    const raw = localStorage.getItem(cacheKeyLecciones(cursoId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function guardarLeccionesCache(cursoId, lecciones) {
  try {
    localStorage.setItem(cacheKeyLecciones(cursoId), JSON.stringify(lecciones));
  } catch {
    // Ignorar errores de cuota de localStorage
  }
}

function ordenarLecciones(lista) {
  return [...lista].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0) || a.id - b.id);
}

// Buscar el curso del instructor por ID recorriendo las páginas de GET /api/instructor/cursos
async function buscarCursoPropioPorId(cursoId) {
  const idNum = Number(cursoId);
  let page = 1;
  let totalPaginas = 1;

  while (page <= totalPaginas) {
    const res = await getInstructorCursosRequest({ page, limit: 100 });
    const encontrado = (res?.datos || []).find((c) => Number(c.id) === idNum);
    if (encontrado) return encontrado;
    totalPaginas = res?.paginacion?.totalPaginas || 1;
    page += 1;
  }

  return null;
}

export function EditarCursoPage() {
  const { id } = useParams();

  // Estado del curso
  const [curso, setCurso] = useState(null);
  const [cargandoCurso, setCargandoCurso] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');

  const [cursoForm, setCursoForm] = useState({
    titulo: '',
    descripcion: '',
    categoria: '',
    nivel: 'Básico',
  });
  const [cursoErrores, setCursoErrores] = useState({});
  const [guardandoCurso, setGuardandoCurso] = useState(false);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);
  const [cursoFeedback, setCursoFeedback] = useState({ tipo: '', mensaje: '' });

  // Estado de lecciones (contenido y cuestionario)
  const [lecciones, setLecciones] = useState([]);
  const [reordenando, setReordenando] = useState(false);
  const [leccionFeedback, setLeccionFeedback] = useState({ tipo: '', mensaje: '' });

  // Modal/panel inline para crear o editar lección
  const [modoLeccion, setModoLeccion] = useState(null); // null | 'crear-contenido' | 'editar-contenido' | 'crear-cuestionario'
  const [leccionEditandoId, setLeccionEditandoId] = useState(null);
  const [leccionForm, setLeccionForm] = useState({
    titulo: '',
    contenido: '',
    videoUrl: '',
    notaMinima: '70',
  });
  const [leccionErrores, setLeccionErrores] = useState({});
  const [guardandoLeccion, setGuardandoLeccion] = useState(false);

  // Estado del editor de preguntas para un cuestionario seleccionado
  const [cuestionarioActivo, setCuestionarioActivo] = useState(null);
  const [preguntas, setPreguntas] = useState([]);
  const [cargandoPreguntas, setCargandoPreguntas] = useState(false);
  const [preguntaFeedback, setPreguntaFeedback] = useState({ tipo: '', mensaje: '' });
  const [preguntaEditandoId, setPreguntaEditandoId] = useState(null);
  const [preguntaForm, setPreguntaForm] = useState({
    enunciado: '',
    opciones: ['', ''],
    indiceCorrecto: 0,
  });
  const [preguntaErrores, setPreguntaErrores] = useState({});
  const [guardandoPregunta, setGuardandoPregunta] = useState(false);

  // Cargar datos del curso y sus lecciones disponibles
  const cargarCurso = useCallback(async () => {
    setCargandoCurso(true);
    setErrorCarga('');

    try {
      const encontrado = await buscarCursoPropioPorId(id);
      if (!encontrado) {
        setErrorCarga('No se encontró el curso o no tienes permisos para editarlo.');
        return;
      }

      setCurso(encontrado);
      setCursoForm({
        titulo: encontrado.titulo || '',
        descripcion: encontrado.descripcion || '',
        categoria: encontrado.categoria || '',
        nivel: encontrado.nivel || 'Básico',
      });

      const cacheLocal = leerLeccionesCache(id);

      // Si el curso está publicado, sincronizar la lista real desde GET /api/cursos/:id
      if (encontrado.estado === 'publicado') {
        try {
          const detalle = await getCursoDetalleRequest(id);
          const cachePorId = new Map(cacheLocal.map((l) => [l.id, l]));
          const combinadas = ordenarLecciones(
            (detalle?.lecciones || []).map((leccionApi) => ({
              ...(cachePorId.get(leccionApi.id) || {}),
              ...leccionApi,
            }))
          );
          setLecciones(combinadas);
          guardarLeccionesCache(id, combinadas);
        } catch {
          setLecciones(ordenarLecciones(cacheLocal));
        }
      } else {
        setLecciones(ordenarLecciones(cacheLocal));
      }
    } catch (err) {
      setErrorCarga(getApiErrorMessage(err, 'No se pudo cargar el curso'));
    } finally {
      setCargandoCurso(false);
    }
  }, [id]);

  useEffect(() => {
    cargarCurso();
  }, [cargarCurso]);

  const actualizarListaLecciones = (updater) => {
    setLecciones((prev) => {
      const next = ordenarLecciones(
        typeof updater === 'function' ? updater(prev) : updater
      );
      guardarLeccionesCache(id, next);
      return next;
    });
  };

  // ---------- Acciones del curso (PUT /api/cursos/:id y PATCH /api/cursos/:id/estado) ----------

  const handleCursoChange = (event) => {
    const { name, value } = event.target;
    setCursoForm((prev) => ({ ...prev, [name]: value }));
    setCursoErrores((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleGuardarCurso = async (event) => {
    event.preventDefault();
    setCursoFeedback({ tipo: '', mensaje: '' });

    const errores = {};
    if (!cursoForm.titulo.trim()) errores.titulo = 'El título es obligatorio';
    if (!cursoForm.descripcion.trim())
      errores.descripcion = 'La descripción es obligatoria';
    if (!cursoForm.categoria.trim()) errores.categoria = 'La categoría es obligatoria';
    if (!cursoForm.nivel.trim()) errores.nivel = 'El nivel es obligatorio';

    setCursoErrores(errores);
    if (Object.keys(errores).length > 0) return;

    setGuardandoCurso(true);
    try {
      const actualizado = await editarCursoRequest(id, {
        titulo: cursoForm.titulo.trim(),
        descripcion: cursoForm.descripcion.trim(),
        categoria: cursoForm.categoria.trim(),
        nivel: cursoForm.nivel.trim(),
      });
      setCurso(actualizado);
      setCursoFeedback({
        tipo: 'exito',
        mensaje: 'Los datos del curso se actualizaron correctamente.',
      });
    } catch (err) {
      setCursoFeedback({
        tipo: 'error',
        mensaje: getApiErrorMessage(err, 'No se pudieron guardar los cambios del curso'),
      });
      setCursoErrores(getApiErrorDetails(err));
    } finally {
      setGuardandoCurso(false);
    }
  };

  const handleCambiarEstado = async (nuevoEstado) => {
    setCursoFeedback({ tipo: '', mensaje: '' });
    setCambiandoEstado(true);

    try {
      const actualizado = await cambiarEstadoCursoRequest(id, nuevoEstado);
      setCurso(actualizado);
      setCursoFeedback({
        tipo: 'exito',
        mensaje:
          nuevoEstado === 'publicado'
            ? 'Curso publicado correctamente.'
            : 'Curso archivado correctamente.',
      });
    } catch (err) {
      setCursoFeedback({
        tipo: 'error',
        mensaje: getApiErrorMessage(err, 'No se pudo cambiar el estado del curso'),
      });
    } finally {
      setCambiandoEstado(false);
    }
  };

  // ---------- Acciones de lecciones y orden (MA-32) ----------

  const abrirCrearContenido = () => {
    setModoLeccion('crear-contenido');
    setLeccionEditandoId(null);
    setLeccionForm({ titulo: '', contenido: '', videoUrl: '', notaMinima: '70' });
    setLeccionErrores({});
    setLeccionFeedback({ tipo: '', mensaje: '' });
  };

  const abrirEditarContenido = (leccion) => {
    setModoLeccion('editar-contenido');
    setLeccionEditandoId(leccion.id);
    setLeccionForm({
      titulo: leccion.titulo || '',
      contenido: leccion.contenido || '',
      videoUrl: leccion.videoUrl || '',
      notaMinima: '70',
    });
    setLeccionErrores({});
    setLeccionFeedback({ tipo: '', mensaje: '' });
  };

  const abrirCrearCuestionario = () => {
    setModoLeccion('crear-cuestionario');
    setLeccionEditandoId(null);
    setLeccionForm({ titulo: '', contenido: '', videoUrl: '', notaMinima: '70' });
    setLeccionErrores({});
    setLeccionFeedback({ tipo: '', mensaje: '' });
  };

  const cerrarFormLeccion = () => {
    setModoLeccion(null);
    setLeccionEditandoId(null);
    setLeccionErrores({});
  };

  const handleGuardarLeccion = async (event) => {
    event.preventDefault();
    setLeccionFeedback({ tipo: '', mensaje: '' });

    const errores = {};
    if (!leccionForm.titulo.trim()) errores.titulo = 'El título es obligatorio';

    if (modoLeccion === 'crear-cuestionario') {
      const nota = Number(leccionForm.notaMinima);
      if (
        leccionForm.notaMinima === '' ||
        !Number.isInteger(nota) ||
        nota < 0 ||
        nota > 100
      ) {
        errores.notaMinima = 'La nota mínima debe ser un entero entre 0 y 100';
      }
    } else {
      if (!leccionForm.contenido.trim()) {
        errores.contenido = 'El contenido es obligatorio';
      }
      if (leccionForm.videoUrl.trim()) {
        try {
          new URL(leccionForm.videoUrl.trim());
        } catch {
          errores.videoUrl = 'La URL del video no es válida (ej. https://...)';
        }
      }
    }

    setLeccionErrores(errores);
    if (Object.keys(errores).length > 0) return;

    setGuardandoLeccion(true);
    try {
      if (modoLeccion === 'crear-contenido') {
        const creada = await crearLeccionRequest(id, {
          titulo: leccionForm.titulo.trim(),
          contenido: leccionForm.contenido.trim(),
          videoUrl: leccionForm.videoUrl.trim(),
        });
        actualizarListaLecciones((prev) => [...prev, creada]);
        setLeccionFeedback({
          tipo: 'exito',
          mensaje: `Lección "${creada.titulo}" creada correctamente.`,
        });
      } else if (modoLeccion === 'editar-contenido') {
        const editada = await editarLeccionRequest(leccionEditandoId, {
          titulo: leccionForm.titulo.trim(),
          contenido: leccionForm.contenido.trim(),
          videoUrl: leccionForm.videoUrl.trim(),
        });
        actualizarListaLecciones((prev) =>
          prev.map((l) => (l.id === editada.id ? { ...l, ...editada } : l))
        );
        setLeccionFeedback({
          tipo: 'exito',
          mensaje: `Lección "${editada.titulo}" actualizada correctamente.`,
        });
      } else if (modoLeccion === 'crear-cuestionario') {
        const creado = await crearCuestionarioRequest(id, {
          titulo: leccionForm.titulo.trim(),
          notaMinima: Number(leccionForm.notaMinima),
        });
        actualizarListaLecciones((prev) => [...prev, creado]);
        setLeccionFeedback({
          tipo: 'exito',
          mensaje: `Cuestionario "${creado.titulo}" creado correctamente. Ahora puedes agregarle preguntas.`,
        });
        // Abrir automáticamente el editor de preguntas para el cuestionario recién creado
        abrirEditorPreguntas(creado);
      }

      cerrarFormLeccion();
    } catch (err) {
      setLeccionFeedback({
        tipo: 'error',
        mensaje: getApiErrorMessage(err, 'No se pudo guardar la lección'),
      });
      setLeccionErrores(getApiErrorDetails(err));
    } finally {
      setGuardandoLeccion(false);
    }
  };

  const handleEliminarLeccion = async (leccion) => {
    const confirmado = window.confirm(
      `¿Eliminar la lección "${leccion.titulo}"?`
    );
    if (!confirmado) return;

    setLeccionFeedback({ tipo: '', mensaje: '' });
    try {
      await eliminarLeccionRequest(leccion.id);
      actualizarListaLecciones((prev) => prev.filter((l) => l.id !== leccion.id));
      if (cuestionarioActivo?.id === leccion.id) {
        setCuestionarioActivo(null);
        setPreguntas([]);
      }
      setLeccionFeedback({
        tipo: 'exito',
        mensaje: `Lección "${leccion.titulo}" eliminada correctamente.`,
      });
    } catch (err) {
      setLeccionFeedback({
        tipo: 'error',
        mensaje: getApiErrorMessage(err, 'No se pudo eliminar la lección'),
      });
    }
  };

  const handleMoverLeccion = async (indice, direccion) => {
    const destino = indice + direccion;
    if (destino < 0 || destino >= lecciones.length) return;

    const ordenAnterior = lecciones;
    const reordenadas = [...lecciones];
    const [movida] = reordenadas.splice(indice, 1);
    reordenadas.splice(destino, 0, movida);

    const conOrdenActualizado = reordenadas.map((leccion, idx) => ({
      ...leccion,
      orden: idx + 1,
    }));

    setLecciones(conOrdenActualizado);
    setReordenando(true);
    setLeccionFeedback({ tipo: '', mensaje: '' });

    try {
      await reordenarLeccionesRequest(
        id,
        conOrdenActualizado.map((l) => l.id)
      );
      guardarLeccionesCache(id, conOrdenActualizado);
      setLeccionFeedback({
        tipo: 'exito',
        mensaje: 'Orden de lecciones guardado correctamente.',
      });
    } catch (err) {
      setLecciones(ordenAnterior);
      setLeccionFeedback({
        tipo: 'error',
        mensaje: getApiErrorMessage(err, 'No se pudo guardar el nuevo orden'),
      });
    } finally {
      setReordenando(false);
    }
  };

  // ---------- Editor de preguntas para cuestionarios (MA-32) ----------

  const resetFormPregunta = () => {
    setPreguntaEditandoId(null);
    setPreguntaForm({
      enunciado: '',
      opciones: ['', ''],
      indiceCorrecto: 0,
    });
    setPreguntaErrores({});
  };

  const cargarPreguntas = async (cuestionarioId) => {
    setCargandoPreguntas(true);
    setPreguntaFeedback({ tipo: '', mensaje: '' });
    try {
      const lista = await getPreguntasCuestionarioRequest(cuestionarioId);
      setPreguntas(Array.isArray(lista) ? lista : []);
    } catch (err) {
      setPreguntaFeedback({
        tipo: 'error',
        mensaje: getApiErrorMessage(err, 'No se pudieron cargar las preguntas'),
      });
    } finally {
      setCargandoPreguntas(false);
    }
  };

  const abrirEditorPreguntas = (cuestionario) => {
    setCuestionarioActivo(cuestionario);
    resetFormPregunta();
    cargarPreguntas(cuestionario.id);
  };

  const handleEditarPregunta = (pregunta) => {
    setPreguntaEditandoId(pregunta.id);
    setPreguntaForm({
      enunciado: pregunta.enunciado || '',
      opciones: Array.isArray(pregunta.opciones) && pregunta.opciones.length >= 2
        ? [...pregunta.opciones]
        : ['', ''],
      indiceCorrecto: Number(pregunta.indiceCorrecto) || 0,
    });
    setPreguntaErrores({});
    setPreguntaFeedback({ tipo: '', mensaje: '' });
  };

  const handleOpcionChange = (indice, valor) => {
    setPreguntaForm((prev) => {
      const nuevas = [...prev.opciones];
      nuevas[indice] = valor;
      return { ...prev, opciones: nuevas };
    });
    setPreguntaErrores((prev) => ({ ...prev, opciones: undefined }));
  };

  const handleAgregarOpcion = () => {
    if (preguntaForm.opciones.length >= 6) return;
    setPreguntaForm((prev) => ({
      ...prev,
      opciones: [...prev.opciones, ''],
    }));
  };

  const handleQuitarOpcion = (indice) => {
    if (preguntaForm.opciones.length <= 2) return;
    setPreguntaForm((prev) => {
      const nuevas = prev.opciones.filter((_, i) => i !== indice);
      let nuevoIndice = prev.indiceCorrecto;
      if (indice === prev.indiceCorrecto) {
        nuevoIndice = 0;
      } else if (indice < prev.indiceCorrecto) {
        nuevoIndice = prev.indiceCorrecto - 1;
      }
      return { ...prev, opciones: nuevas, indiceCorrecto: nuevoIndice };
    });
  };

  const handleGuardarPregunta = async (event) => {
    event.preventDefault();
    if (!cuestionarioActivo) return;
    setPreguntaFeedback({ tipo: '', mensaje: '' });

    const opcionesLimpias = preguntaForm.opciones.map((o) => o.trim());
    const errores = {};

    if (!preguntaForm.enunciado.trim()) {
      errores.enunciado = 'El enunciado es obligatorio';
    }
    if (opcionesLimpias.length < 2 || opcionesLimpias.length > 6) {
      errores.opciones = 'Debe haber entre 2 y 6 opciones';
    } else if (opcionesLimpias.some((o) => !o)) {
      errores.opciones = 'Ninguna opción puede quedar vacía';
    }
    if (
      preguntaForm.indiceCorrecto < 0 ||
      preguntaForm.indiceCorrecto >= opcionesLimpias.length
    ) {
      errores.indiceCorrecto = 'Selecciona una opción correcta válida';
    }

    setPreguntaErrores(errores);
    if (Object.keys(errores).length > 0) return;

    setGuardandoPregunta(true);
    const payload = {
      enunciado: preguntaForm.enunciado.trim(),
      opciones: opcionesLimpias,
      indiceCorrecto: Number(preguntaForm.indiceCorrecto),
    };

    try {
      if (preguntaEditandoId) {
        const actualizada = await editarPreguntaRequest(preguntaEditandoId, payload);
        setPreguntas((prev) =>
          prev.map((p) => (p.id === actualizada.id ? actualizada : p))
        );
        setPreguntaFeedback({
          tipo: 'exito',
          mensaje: 'Pregunta actualizada correctamente.',
        });
      } else {
        const creada = await crearPreguntaRequest(cuestionarioActivo.id, payload);
        setPreguntas((prev) => [...prev, creada]);
        setPreguntaFeedback({
          tipo: 'exito',
          mensaje: 'Pregunta agregada correctamente.',
        });
      }
      resetFormPregunta();
    } catch (err) {
      setPreguntaFeedback({
        tipo: 'error',
        mensaje: getApiErrorMessage(err, 'No se pudo guardar la pregunta'),
      });
      setPreguntaErrores(getApiErrorDetails(err));
    } finally {
      setGuardandoPregunta(false);
    }
  };

  const handleEliminarPregunta = async (pregunta) => {
    const confirmado = window.confirm('¿Eliminar esta pregunta del cuestionario?');
    if (!confirmado) return;

    setPreguntaFeedback({ tipo: '', mensaje: '' });
    try {
      await eliminarPreguntaRequest(pregunta.id);
      setPreguntas((prev) => prev.filter((p) => p.id !== pregunta.id));
      if (preguntaEditandoId === pregunta.id) {
        resetFormPregunta();
      }
      setPreguntaFeedback({
        tipo: 'exito',
        mensaje: 'Pregunta eliminada correctamente.',
      });
    } catch (err) {
      setPreguntaFeedback({
        tipo: 'error',
        mensaje: getApiErrorMessage(err, 'No se pudo eliminar la pregunta'),
      });
    }
  };

  if (cargandoCurso) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Cargando editor del curso...</span>
      </div>
    );
  }

  if (errorCarga || !curso) {
    return (
      <section className="space-y-4">
        <Link
          to="/instructor/cursos"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver a mis cursos</span>
        </Link>
        <div className="rounded-2xl border border-dashed border-red-200 bg-white p-8 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">
            No se pudo abrir el editor
          </h1>
          <p className="mt-1 text-sm text-slate-600">{errorCarga}</p>
          <button
            type="button"
            onClick={cargarCurso}
            className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Reintentar
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/instructor/cursos"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver a mis cursos</span>
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {curso.titulo}
            </h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                BADGE_ESTADO[curso.estado] || 'bg-slate-100 text-slate-600'
              }`}
            >
              {curso.estado}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Edita la información del curso, administra lecciones, orden y cuestionarios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {curso.estado !== 'publicado' ? (
            <button
              type="button"
              disabled={cambiandoEstado}
              onClick={() => handleCambiarEstado('publicado')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {cambiandoEstado ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Globe className="h-4 w-4" />
              )}
              <span>Publicar</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={cambiandoEstado}
              onClick={() => handleCambiarEstado('archivado')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-sm font-medium text-amber-700 transition-colors hover:bg-amber-100 disabled:opacity-60"
            >
              {cambiandoEstado ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Archive className="h-4 w-4" />
              )}
              <span>Archivar</span>
            </button>
          )}

          <Link
            to={`/instructor/cursos/${id}/panel`}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <BarChart3 className="h-4 w-4" />
            <span>Ver panel</span>
          </Link>
        </div>
      </div>

      {/* Grid principal: Datos del curso + Gestor de lecciones */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sección 1: Formulario de edición del curso */}
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-slate-900">
            <PencilLine className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-semibold">Datos del curso</h2>
          </div>

          {cursoFeedback.mensaje && (
            <div
              role={cursoFeedback.tipo === 'error' ? 'alert' : 'status'}
              className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-xs ${
                cursoFeedback.tipo === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              {cursoFeedback.tipo === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{cursoFeedback.mensaje}</span>
            </div>
          )}

          <form onSubmit={handleGuardarCurso} noValidate className="mt-4 space-y-4">
            <div>
              <label htmlFor="titulo" className="text-sm font-medium text-slate-700">
                Título
              </label>
              <input
                id="titulo"
                name="titulo"
                type="text"
                value={cursoForm.titulo}
                onChange={handleCursoChange}
                className={inputClass(cursoErrores.titulo)}
              />
              {cursoErrores.titulo && (
                <p className="mt-1 text-xs text-red-600">{cursoErrores.titulo}</p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="categoria" className="text-sm font-medium text-slate-700">
                  Categoría
                </label>
                <input
                  id="categoria"
                  name="categoria"
                  type="text"
                  value={cursoForm.categoria}
                  onChange={handleCursoChange}
                  className={inputClass(cursoErrores.categoria)}
                />
                {cursoErrores.categoria && (
                  <p className="mt-1 text-xs text-red-600">{cursoErrores.categoria}</p>
                )}
              </div>

              <div>
                <label htmlFor="nivel" className="text-sm font-medium text-slate-700">
                  Nivel
                </label>
                <select
                  id="nivel"
                  name="nivel"
                  value={cursoForm.nivel}
                  onChange={handleCursoChange}
                  className={inputClass(cursoErrores.nivel)}
                >
                  {NIVELES.map((nivel) => (
                    <option key={nivel} value={nivel}>
                      {nivel}
                    </option>
                  ))}
                  {!NIVELES.includes(cursoForm.nivel) && cursoForm.nivel && (
                    <option value={cursoForm.nivel}>{cursoForm.nivel}</option>
                  )}
                </select>
                {cursoErrores.nivel && (
                  <p className="mt-1 text-xs text-red-600">{cursoErrores.nivel}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="descripcion" className="text-sm font-medium text-slate-700">
                Descripción
              </label>
              <textarea
                id="descripcion"
                name="descripcion"
                rows={4}
                value={cursoForm.descripcion}
                onChange={handleCursoChange}
                className={inputClass(cursoErrores.descripcion)}
              />
              {cursoErrores.descripcion && (
                <p className="mt-1 text-xs text-red-600">{cursoErrores.descripcion}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={guardandoCurso}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-70"
            >
              {guardandoCurso ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{guardandoCurso ? 'Guardando...' : 'Guardar cambios'}</span>
            </button>
          </form>
        </div>

        {/* Sección 2: Editor de lecciones y reordenamiento */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6 lg:col-span-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Lecciones ({lecciones.length})
              </h2>
              <p className="text-xs text-slate-500">
                Agrega lecciones de contenido o cuestionarios y ajusta su orden.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={abrirCrearContenido}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Lección de contenido</span>
              </button>
              <button
                type="button"
                onClick={abrirCrearCuestionario}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>Cuestionario</span>
              </button>
            </div>
          </div>

          {leccionFeedback.mensaje && (
            <div
              role={leccionFeedback.tipo === 'error' ? 'alert' : 'status'}
              className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                leccionFeedback.tipo === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              {leccionFeedback.tipo === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{leccionFeedback.mensaje}</span>
            </div>
          )}

          {/* Formulario inline para crear/editar lección o crear cuestionario */}
          {modoLeccion && (
            <form
              onSubmit={handleGuardarLeccion}
              noValidate
              className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  {modoLeccion === 'crear-contenido' && 'Nueva lección de contenido'}
                  {modoLeccion === 'editar-contenido' && 'Editar lección de contenido'}
                  {modoLeccion === 'crear-cuestionario' && 'Nuevo cuestionario'}
                </h3>
                <button
                  type="button"
                  onClick={cerrarFormLeccion}
                  aria-label="Cerrar formulario"
                  className="cursor-pointer rounded-md p-1 text-slate-500 hover:bg-slate-200/60"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Título</label>
                <input
                  type="text"
                  value={leccionForm.titulo}
                  onChange={(e) => {
                    setLeccionForm((p) => ({ ...p, titulo: e.target.value }));
                    setLeccionErrores((p) => ({ ...p, titulo: undefined }));
                  }}
                  placeholder={
                    modoLeccion === 'crear-cuestionario'
                      ? 'Ej. Cuestionario 1'
                      : 'Ej. Introducción a Express'
                  }
                  className={inputClass(leccionErrores.titulo)}
                />
                {leccionErrores.titulo && (
                  <p className="mt-1 text-xs text-red-600">{leccionErrores.titulo}</p>
                )}
              </div>

              {modoLeccion === 'crear-cuestionario' ? (
                <div>
                  <label className="text-xs font-medium text-slate-700">
                    Nota mínima de aprobación (0 - 100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={leccionForm.notaMinima}
                    onChange={(e) => {
                      setLeccionForm((p) => ({ ...p, notaMinima: e.target.value }));
                      setLeccionErrores((p) => ({ ...p, notaMinima: undefined }));
                    }}
                    className={inputClass(leccionErrores.notaMinima)}
                  />
                  {leccionErrores.notaMinima && (
                    <p className="mt-1 text-xs text-red-600">
                      {leccionErrores.notaMinima}
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-medium text-slate-700">
                      Contenido de texto
                    </label>
                    <textarea
                      rows={4}
                      value={leccionForm.contenido}
                      onChange={(e) => {
                        setLeccionForm((p) => ({ ...p, contenido: e.target.value }));
                        setLeccionErrores((p) => ({ ...p, contenido: undefined }));
                      }}
                      placeholder="Escribe el contenido educativo de esta lección..."
                      className={inputClass(leccionErrores.contenido)}
                    />
                    {leccionErrores.contenido && (
                      <p className="mt-1 text-xs text-red-600">
                        {leccionErrores.contenido}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700">
                      Enlace a video (opcional)
                    </label>
                    <input
                      type="url"
                      value={leccionForm.videoUrl}
                      onChange={(e) => {
                        setLeccionForm((p) => ({ ...p, videoUrl: e.target.value }));
                        setLeccionErrores((p) => ({ ...p, videoUrl: undefined }));
                      }}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className={inputClass(leccionErrores.videoUrl)}
                    />
                    {leccionErrores.videoUrl && (
                      <p className="mt-1 text-xs text-red-600">
                        {leccionErrores.videoUrl}
                      </p>
                    )}
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={cerrarFormLeccion}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoLeccion}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-70"
                >
                  {guardandoLeccion && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{guardandoLeccion ? 'Guardando...' : 'Guardar'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Lista de lecciones */}
          {lecciones.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
              Aún no hay lecciones en este curso. Agrega al menos una lección para
              poder publicarlo.
            </div>
          ) : (
            <ol className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {lecciones.map((leccion, index) => {
                const esCuestionario = leccion.tipo === 'cuestionario';
                const activo = cuestionarioActivo?.id === leccion.id;

                return (
                  <li
                    key={leccion.id}
                    className={`flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                      activo ? 'bg-indigo-50/50' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-700">
                        {leccion.orden}
                      </span>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        {esCuestionario ? (
                          <ClipboardCheck className="h-4 w-4" />
                        ) : (
                          <FileText className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {leccion.titulo}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              esCuestionario
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-sky-50 text-sky-700'
                            }`}
                          >
                            {esCuestionario ? 'Cuestionario' : 'Contenido'}
                          </span>
                          {esCuestionario && leccion.notaMinima != null && (
                            <span>Nota mínima: {leccion.notaMinima}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {/* Controles de orden */}
                      <button
                        type="button"
                        disabled={reordenando || index === 0}
                        onClick={() => handleMoverLeccion(index, -1)}
                        aria-label="Subir lección"
                        title="Subir"
                        className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={reordenando || index === lecciones.length - 1}
                        onClick={() => handleMoverLeccion(index, 1)}
                        aria-label="Bajar lección"
                        title="Bajar"
                        className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>

                      {esCuestionario ? (
                        <button
                          type="button"
                          onClick={() => abrirEditorPreguntas(leccion)}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            activo
                              ? 'bg-indigo-600 text-white'
                              : 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                          }`}
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                          <span>Preguntas</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => abrirEditarContenido(leccion)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <PencilLine className="h-3.5 w-3.5" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminarLeccion(leccion)}
                            aria-label={`Eliminar ${leccion.titulo}`}
                            className="cursor-pointer rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>

      {/* Sección 3: Editor de preguntas de opción múltiple para el cuestionario seleccionado */}
      {cuestionarioActivo && (
        <div className="space-y-5 rounded-2xl border border-indigo-200 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <ClipboardCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Preguntas de: {cuestionarioActivo.titulo}
                </h2>
                <p className="text-xs text-slate-500">
                  Crea, edita o elimina preguntas de opción múltiple (2 a 6 opciones) y
                  marca la respuesta correcta.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCuestionarioActivo(null);
                setPreguntas([]);
                resetFormPregunta();
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cerrar editor</span>
            </button>
          </div>

          {preguntaFeedback.mensaje && (
            <div
              role={preguntaFeedback.tipo === 'error' ? 'alert' : 'status'}
              className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                preguntaFeedback.tipo === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              {preguntaFeedback.tipo === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{preguntaFeedback.mensaje}</span>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Formulario crear / editar pregunta */}
            <form
              onSubmit={handleGuardarPregunta}
              noValidate
              className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  {preguntaEditandoId ? 'Editar pregunta' : 'Nueva pregunta'}
                </h3>
                {preguntaEditandoId && (
                  <button
                    type="button"
                    onClick={resetFormPregunta}
                    className="cursor-pointer text-xs font-medium text-indigo-600 hover:underline"
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Enunciado</label>
                <textarea
                  rows={2}
                  value={preguntaForm.enunciado}
                  onChange={(e) => {
                    setPreguntaForm((p) => ({ ...p, enunciado: e.target.value }));
                    setPreguntaErrores((p) => ({ ...p, enunciado: undefined }));
                  }}
                  placeholder="Ej. ¿Qué método HTTP crea un nuevo recurso?"
                  className={inputClass(preguntaErrores.enunciado)}
                />
                {preguntaErrores.enunciado && (
                  <p className="mt-1 text-xs text-red-600">
                    {preguntaErrores.enunciado}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">
                    Opciones (marca la correcta)
                  </span>
                  <button
                    type="button"
                    disabled={preguntaForm.opciones.length >= 6}
                    onClick={handleAgregarOpcion}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Agregar opción</span>
                  </button>
                </div>

                {preguntaForm.opciones.map((opcion, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="indiceCorrecto"
                      checked={preguntaForm.indiceCorrecto === idx}
                      onChange={() =>
                        setPreguntaForm((p) => ({ ...p, indiceCorrecto: idx }))
                      }
                      aria-label={`Marcar opción ${idx + 1} como correcta`}
                      className="h-4 w-4 cursor-pointer accent-emerald-600"
                    />
                    <input
                      type="text"
                      value={opcion}
                      onChange={(e) => handleOpcionChange(idx, e.target.value)}
                      placeholder={`Opción ${idx + 1}`}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                    {preguntaForm.opciones.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleQuitarOpcion(idx)}
                        aria-label={`Quitar opción ${idx + 1}`}
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}

                {preguntaErrores.opciones && (
                  <p className="text-xs text-red-600">{preguntaErrores.opciones}</p>
                )}
                {preguntaErrores.indiceCorrecto && (
                  <p className="text-xs text-red-600">
                    {preguntaErrores.indiceCorrecto}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={guardandoPregunta}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-70"
              >
                {guardandoPregunta && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {guardandoPregunta
                    ? 'Guardando...'
                    : preguntaEditandoId
                      ? 'Actualizar pregunta'
                      : 'Agregar pregunta'}
                </span>
              </button>
            </form>

            {/* Listado de preguntas existentes */}
            <div className="space-y-3 lg:col-span-7">
              <h3 className="text-sm font-semibold text-slate-900">
                Preguntas registradas ({preguntas.length})
              </h3>

              {cargandoPreguntas ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                  <span>Cargando preguntas...</span>
                </div>
              ) : preguntas.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                  Este cuestionario todavía no tiene preguntas. Agrega la primera desde
                  el formulario.
                </div>
              ) : (
                <div className="space-y-3">
                  {preguntas.map((pregunta, idx) => (
                    <article
                      key={pregunta.id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900">
                          {idx + 1}. {pregunta.enunciado}
                        </p>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEditarPregunta(pregunta)}
                            className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminarPregunta(pregunta)}
                            aria-label="Eliminar pregunta"
                            className="cursor-pointer rounded-lg border border-red-200 p-1 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <ul className="mt-3 space-y-1.5">
                        {(pregunta.opciones || []).map((opcion, opIdx) => {
                          const esCorrecta = opIdx === pregunta.indiceCorrecto;
                          return (
                            <li
                              key={opIdx}
                              className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-xs ${
                                esCorrecta
                                  ? 'bg-emerald-50 font-medium text-emerald-800'
                                  : 'bg-slate-50 text-slate-600'
                              }`}
                            >
                              <span>{opcion}</span>
                              {esCorrecta && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Correcta
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default EditarCursoPage;
