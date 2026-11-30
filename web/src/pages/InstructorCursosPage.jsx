import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Archive,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Globe,
  Loader2,
  PencilLine,
  PlusCircle,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import {
  cambiarEstadoCursoRequest,
  eliminarCursoRequest,
  getApiErrorMessage,
  getInstructorCursosRequest,
} from '../services/api';

// Cantidad de cursos del instructor solicitados por pagina
const LIMITE_POR_PAGINA = 3;

const FILTROS_ESTADO = [
  { value: '', label: 'Todos' },
  { value: 'borrador', label: 'Borradores' },
  { value: 'publicado', label: 'Publicados' },
  { value: 'archivado', label: 'Archivados' },
];

const BADGE_ESTADO = {
  borrador: 'bg-amber-50 text-amber-700 border-amber-200',
  publicado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  archivado: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function InstructorCursosPage() {
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [page, setPage] = useState(1);
  const [procesandoId, setProcesandoId] = useState(null);
  const [accionError, setAccionError] = useState('');
  const [accionExito, setAccionExito] = useState('');

  const { data, loading, error, refetch } = useFetch(
    () =>
      getInstructorCursosRequest({
        page,
        limit: LIMITE_POR_PAGINA,
        estado: estadoFiltro || undefined,
      }),
    [page, estadoFiltro]
  );

  const cursos = Array.isArray(data?.datos) ? data.datos : [];
  const paginaActual = data?.paginacion?.pagina ?? page;
  const totalPaginas = data?.paginacion?.totalPaginas ?? 0;
  const totalCursos = data?.paginacion?.total ?? 0;

  const handleFiltroEstado = (nuevoEstado) => {
    setEstadoFiltro(nuevoEstado);
    setPage(1);
    setAccionError('');
    setAccionExito('');
  };

  const handleCambiarEstado = async (curso, nuevoEstado) => {
    setAccionError('');
    setAccionExito('');
    setProcesandoId(curso.id);

    try {
      await cambiarEstadoCursoRequest(curso.id, nuevoEstado);
      setAccionExito(
        nuevoEstado === 'publicado'
          ? `El curso "${curso.titulo}" fue publicado correctamente.`
          : `El curso "${curso.titulo}" fue archivado correctamente.`
      );
      refetch();
    } catch (err) {
      setAccionError(
        getApiErrorMessage(err, 'No se pudo actualizar el estado del curso')
      );
    } finally {
      setProcesandoId(null);
    }
  };

  const handleEliminar = async (curso) => {
    const confirmado = window.confirm(
      `¿Seguro que deseas eliminar el curso "${curso.titulo}"? Esta acción no se puede deshacer.`
    );
    if (!confirmado) return;

    setAccionError('');
    setAccionExito('');
    setProcesandoId(curso.id);

    try {
      await eliminarCursoRequest(curso.id);
      setAccionExito(`El curso "${curso.titulo}" fue eliminado correctamente.`);
      refetch();
    } catch (err) {
      setAccionError(getApiErrorMessage(err, 'No se pudo eliminar el curso'));
    } finally {
      setProcesandoId(null);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Mis cursos (Instructor)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Administra tus cursos en borrador, publicados o archivados.
          </p>
        </div>

        <Link
          to="/instructor/cursos/nuevo"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Crear nuevo curso</span>
        </Link>
      </div>

      {/* Filtro por estado */}
      <div className="flex flex-wrap items-center gap-2">
        {FILTROS_ESTADO.map((item) => (
          <button
            key={item.value || 'todos'}
            type="button"
            onClick={() => handleFiltroEstado(item.value)}
            className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
              estadoFiltro === item.value
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Alertas de acciones */}
      {accionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{accionError}</span>
        </div>
      )}

      {accionExito && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{accionExito}</span>
        </div>
      )}

      {/* Carga */}
      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Cargando tus cursos...</span>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-2xl border border-dashed border-red-200 bg-white p-8 text-center shadow-2xs sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            No se pudieron cargar tus cursos
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">{error}</p>
          <button
            type="button"
            onClick={refetch}
            className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reintentar
          </button>
        </div>
      )}

      {/* Estado vacío */}
      {!loading && !error && cursos.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-2xs sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <FolderKanban className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            {estadoFiltro
              ? `No tienes cursos en estado "${estadoFiltro}"`
              : 'Todavía no has creado ningún curso'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            Crea tu primer curso en borrador, añade lecciones o cuestionarios y
            publícalo cuando esté listo.
          </p>
          <Link
            to="/instructor/cursos/nuevo"
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Crear nuevo curso</span>
          </Link>
        </div>
      )}

      {/* Listado de cursos */}
      {!loading && !error && cursos.length > 0 && (
        <div className="space-y-4">
          <p className="text-xs font-medium text-slate-500">
            {totalCursos} {totalCursos === 1 ? 'curso encontrado' : 'cursos encontrados'}
          </p>

          <div className="grid gap-4">
            {cursos.map((curso) => {
              const ocupado = procesandoId === curso.id;
              const badgeClase =
                BADGE_ESTADO[curso.estado] ||
                'bg-slate-100 text-slate-600 border-slate-200';

              return (
                <article
                  key={curso.id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeClase}`}
                      >
                        {curso.estado}
                      </span>
                      {curso.categoria && (
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                          {curso.categoria}
                        </span>
                      )}
                      {curso.nivel && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600">
                          {curso.nivel}
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg font-semibold text-slate-900">
                      {curso.titulo}
                    </h2>

                    <p className="line-clamp-2 text-sm text-slate-600">
                      {curso.descripcion}
                    </p>
                  </div>

                  {/* Acciones */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/instructor/cursos/${curso.id}/editar`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-indigo-700"
                    >
                      <PencilLine className="h-3.5 w-3.5" />
                      <span>Editar</span>
                    </Link>

                    <Link
                      to={`/instructor/cursos/${curso.id}/panel`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      <span>Panel</span>
                    </Link>

                    {curso.estado !== 'publicado' ? (
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => handleCambiarEstado(curso, 'publicado')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {ocupado ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Globe className="h-3.5 w-3.5" />
                        )}
                        <span>Publicar</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => handleCambiarEstado(curso, 'archivado')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {ocupado ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" />
                        )}
                        <span>Archivar</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => handleEliminar(curso)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {totalPaginas > 1 && (
            <nav
              aria-label="Paginación de mis cursos"
              className="flex flex-wrap items-center justify-center gap-3 pt-2"
            >
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={paginaActual <= 1}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </button>
              <span className="text-sm text-slate-600">
                Página {paginaActual} de {totalPaginas}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPaginas, p + 1))}
                disabled={paginaActual >= totalPaginas}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Siguiente
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}

export default InstructorCursosPage;
