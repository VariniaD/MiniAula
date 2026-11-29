import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Loader2,
  PencilLine,
  RotateCcw,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { getResumenCursoRequest } from '../services/api';

const BADGE_ESTADO = {
  borrador: 'bg-amber-50 text-amber-700 border-amber-200',
  publicado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  archivado: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function PanelCursoPage() {
  const { id } = useParams();

  const {
    data: resumen,
    loading,
    error,
    refetch,
  } = useFetch(() => getResumenCursoRequest(id), [id]);

  const inscritos = resumen?.inscritos ?? 0;
  const progresoPromedio = resumen?.progresoPromedio ?? 0;
  const notaPromedio = resumen?.notaPromedio ?? 0;
  const detencion = resumen?.leccionMayorDetencion || null;

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Link
            to="/instructor/cursos"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver a mis cursos</span>
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {resumen?.curso?.titulo
                ? `${resumen.curso.titulo} · Resumen`
                : `Panel del curso #${id}`}
            </h1>
            {resumen?.curso?.estado && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                  BADGE_ESTADO[resumen.curso.estado] ||
                  'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {resumen.curso.estado}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Resumen de inscritos, progreso promedio, nota promedio y punto donde más
            estudiantes se detienen.
          </p>
        </div>

        <Link
          to={`/instructor/cursos/${id}/editar`}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          <PencilLine className="h-4 w-4" />
          <span>Editar curso</span>
        </Link>
      </div>

      {/* Estado de carga */}
      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Cargando estadísticas del curso...</span>
        </div>
      )}

      {/* Estado de error */}
      {!loading && error && (
        <div className="rounded-2xl border border-dashed border-red-200 bg-white p-8 text-center shadow-2xs sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            No se pudieron cargar las métricas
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

      {/* Métricas y estado vacío cuando no hay inscritos */}
      {!loading && !error && resumen && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500">
                <p className="text-xs font-medium">Estudiantes inscritos</p>
                <Users className="h-4 w-4 text-indigo-500" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">{inscritos}</p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500">
                <p className="text-xs font-medium">Progreso promedio</p>
                <TrendingUp className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {progresoPromedio}%
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between text-slate-500">
                <p className="text-xs font-medium">Nota promedio</p>
                <Award className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {notaPromedio}
                <span className="text-base font-medium text-slate-400"> / 100</span>
              </p>
            </div>
          </div>

          {inscritos === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-2xs sm:p-12">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <BookOpen className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                Aún no hay estudiantes inscritos
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
                Cuando los estudiantes se inscriban y comiencen a avanzar en las
                lecciones, verás aquí el progreso promedio y dónde se detienen.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-8">
              <div className="flex items-center gap-2 text-slate-900">
                <BarChart3 className="h-5 w-5 text-indigo-600" />
                <h2 className="text-base font-semibold">
                  Lección donde más estudiantes se detienen
                </h2>
              </div>

              {detencion ? (
                <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                      Mayor punto de retención
                    </p>
                    <p className="mt-1 break-words text-base font-semibold text-slate-900">
                      {detencion.orden}. {detencion.titulo}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center self-start rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 sm:self-center">
                    {detencion.estudiantesDetenidos}{' '}
                    {detencion.estudiantesDetenidos === 1
                      ? 'estudiante detenido'
                      : 'estudiantes detenidos'}
                  </span>
                </div>
              ) : (
                <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                  ¡Excelente! Ningún estudiante se encuentra detenido: todos los
                  inscritos han completado las lecciones del curso.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default PanelCursoPage;
