import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  Loader2,
  PlayCircle,
  RotateCcw,
  User,
} from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { getMisInscripcionesRequest } from '../services/api';

function textoBotonAvance(porcentaje, completado) {
  if (completado || porcentaje >= 100) return 'Repasar curso';
  if (porcentaje > 0) return 'Continuar';
  return 'Empezar';
}

export function MisCursosPage() {
  const { data, loading, error, refetch } = useFetch(
    () => getMisInscripcionesRequest(),
    []
  );

  const inscripciones = Array.isArray(data) ? data : [];

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Mis cursos
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Revisa los cursos en los que estás inscrito y tu porcentaje de avance.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          Explorar catálogo
        </Link>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Cargando tus inscripciones...</span>
        </div>
      )}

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

      {!loading && !error && inscripciones.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-2xs sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <BookMarked className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            Todavía no estás inscrito en ningún curso
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            Explora el catálogo de cursos publicados para inscribirte y comenzar a
            aprender paso a paso.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            Ir al catálogo de cursos
          </Link>
        </div>
      )}

      {!loading && !error && inscripciones.length > 0 && (
        <div className="space-y-4">
          <p className="text-xs font-medium text-slate-500">
            {inscripciones.length}{' '}
            {inscripciones.length === 1 ? 'curso inscrito' : 'cursos inscritos'}
          </p>

          <div className="grid gap-4">
            {inscripciones.map((inscripcion) => {
              const curso = inscripcion.curso;
              if (!curso) return null;

              const totalLecciones = inscripcion.progreso?.totalLecciones ?? 0;
              const leccionesCompletadas =
                inscripcion.progreso?.leccionesCompletadas ?? 0;
              const porcentajeAvance = Math.min(
                100,
                Math.max(0, inscripcion.progreso?.porcentajeAvance ?? 0)
              );
              const estaCompletado = inscripcion.completado || porcentajeAvance === 100;

              return (
                <article
                  key={inscripcion.id}
                  className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-indigo-200 sm:flex-row sm:items-center sm:justify-between sm:p-6"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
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
                      {estaCompletado && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Completado
                        </span>
                      )}
                    </div>

                    <h2 className="truncate text-lg font-semibold text-slate-900">
                      {curso.titulo}
                    </h2>

                    <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      <span>{curso.instructor?.nombre || 'Instructor'}</span>
                    </p>
                  </div>

                  {/* Barra de progreso */}
                  <div className="w-full space-y-2 sm:w-56">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                      <span>
                        {leccionesCompletadas} de {totalLecciones}{' '}
                        {totalLecciones === 1 ? 'lección' : 'lecciones'}
                      </span>
                      <span className="font-semibold text-indigo-700">
                        {porcentajeAvance}%
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={porcentajeAvance}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Avance en ${curso.titulo}`}
                      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                    >
                      <div
                        className={`h-full rounded-full transition-all ${
                          estaCompletado ? 'bg-emerald-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${porcentajeAvance}%` }}
                      />
                    </div>
                  </div>

                  <Link
                    to={`/cursos/${curso.id}`}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
                  >
                    <PlayCircle className="h-4 w-4" />
                    <span>{textoBotonAvance(porcentajeAvance, estaCompletado)}</span>
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export default MisCursosPage;
