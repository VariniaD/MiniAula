import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, FilePlus2, Loader2 } from 'lucide-react';
import {
  crearCursoRequest,
  getApiErrorDetails,
  getApiErrorMessage,
} from '../services/api';

const NIVELES = ['Básico', 'Intermedio', 'Avanzado'];

const inputClass = (hasError) =>
  `mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-100'
  }`;

function validarCurso({ titulo, descripcion, categoria, nivel }) {
  const errores = {};
  if (!titulo.trim()) errores.titulo = 'El título es obligatorio';
  if (!descripcion.trim()) errores.descripcion = 'La descripción es obligatoria';
  if (!categoria.trim()) errores.categoria = 'La categoría es obligatoria';
  if (!nivel.trim()) errores.nivel = 'El nivel es obligatorio';
  return errores;
}

export function CrearCursoPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    titulo: '',
    descripcion: '',
    categoria: '',
    nivel: 'Básico',
  });
  const [errores, setErrores] = useState({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrores((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError('');

    const erroresCliente = validarCurso(form);
    setErrores(erroresCliente);
    if (Object.keys(erroresCliente).length > 0) return;

    setLoading(true);
    try {
      const nuevoCurso = await crearCursoRequest({
        titulo: form.titulo.trim(),
        descripcion: form.descripcion.trim(),
        categoria: form.categoria.trim(),
        nivel: form.nivel.trim(),
      });
      navigate(`/instructor/cursos/${nuevoCurso.id}/editar`, { replace: true });
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'No se pudo crear el curso'));
      setErrores(getApiErrorDetails(error));
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/instructor/cursos"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver a mis cursos</span>
        </Link>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Crear nuevo curso
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Todo curso nuevo se guarda inicialmente en estado borrador para que puedas
          agregar lecciones antes de publicarlo.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
        <div className="flex items-center gap-2 text-slate-900">
          <FilePlus2 className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-semibold">Datos generales del curso</h2>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="titulo" className="text-sm font-medium text-slate-700">
              Título del curso
            </label>
            <input
              id="titulo"
              name="titulo"
              type="text"
              value={form.titulo}
              onChange={handleChange}
              placeholder="Ej. Node.js desde cero"
              aria-invalid={Boolean(errores.titulo)}
              className={inputClass(errores.titulo)}
            />
            {errores.titulo && (
              <p className="mt-1 text-xs text-red-600">{errores.titulo}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="categoria" className="text-sm font-medium text-slate-700">
                Categoría
              </label>
              <input
                id="categoria"
                name="categoria"
                type="text"
                value={form.categoria}
                onChange={handleChange}
                placeholder="Ej. Programación, Diseño, Idiomas"
                aria-invalid={Boolean(errores.categoria)}
                className={inputClass(errores.categoria)}
              />
              {errores.categoria && (
                <p className="mt-1 text-xs text-red-600">{errores.categoria}</p>
              )}
            </div>

            <div>
              <label htmlFor="nivel" className="text-sm font-medium text-slate-700">
                Nivel
              </label>
              <select
                id="nivel"
                name="nivel"
                value={form.nivel}
                onChange={handleChange}
                aria-invalid={Boolean(errores.nivel)}
                className={inputClass(errores.nivel)}
              >
                {NIVELES.map((nivel) => (
                  <option key={nivel} value={nivel}>
                    {nivel}
                  </option>
                ))}
              </select>
              {errores.nivel && (
                <p className="mt-1 text-xs text-red-600">{errores.nivel}</p>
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
              value={form.descripcion}
              onChange={handleChange}
              placeholder="Describe qué aprenderán los estudiantes en este curso..."
              aria-invalid={Boolean(errores.descripcion)}
              className={inputClass(errores.descripcion)}
            />
            {errores.descripcion && (
              <p className="mt-1 text-xs text-red-600">{errores.descripcion}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Link
              to="/instructor/cursos"
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{loading ? 'Creando curso...' : 'Crear borrador'}</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

export default CrearCursoPage;
