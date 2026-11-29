import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Save,
  User,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useFetch } from '../hooks/useFetch';
import {
  actualizarPerfilRequest,
  getApiErrorDetails,
  getApiErrorMessage,
  getPerfilRequest,
} from '../services/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass = (hasError) =>
  `mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-100'
  }`;

function validarPerfil({ nombre, email }) {
  const errores = {};
  const nombreLimpio = nombre.trim();
  const emailLimpio = email.trim();

  if (nombreLimpio.length < 2) {
    errores.nombre = 'El nombre debe tener al menos 2 caracteres';
  } else if (nombreLimpio.length > 100) {
    errores.nombre = 'El nombre no debe superar los 100 caracteres';
  }

  if (!emailLimpio) {
    errores.email = 'El email es obligatorio';
  } else if (!EMAIL_REGEX.test(emailLimpio)) {
    errores.email = 'El formato del email es inválido';
  }

  return errores;
}

export function PerfilPage() {
  const { user, updateUser } = useAuth();
  const { data: perfil, loading, error, refetch } = useFetch(
    () => getPerfilRequest(),
    []
  );

  const [form, setForm] = useState({
    nombre: user?.nombre || '',
    email: user?.email || '',
  });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [feedback, setFeedback] = useState({ tipo: '', mensaje: '' });

  useEffect(() => {
    if (perfil) {
      setForm({
        nombre: perfil.nombre || '',
        email: perfil.email || '',
      });
    }
  }, [perfil]);

  const datosMostrados = perfil || user;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrores((prev) => ({ ...prev, [name]: undefined }));
    setFeedback({ tipo: '', mensaje: '' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback({ tipo: '', mensaje: '' });

    const erroresCliente = validarPerfil(form);
    setErrores(erroresCliente);
    if (Object.keys(erroresCliente).length > 0) return;

    setGuardando(true);
    try {
      const actualizado = await actualizarPerfilRequest({
        nombre: form.nombre.trim(),
        email: form.email.trim(),
      });
      updateUser(actualizado);
      setFeedback({
        tipo: 'exito',
        mensaje: 'Tu perfil se actualizó correctamente.',
      });
    } catch (err) {
      setFeedback({
        tipo: 'error',
        mensaje: getApiErrorMessage(err, 'No se pudo actualizar el perfil'),
      });
      setErrores(getApiErrorDetails(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Mi perfil
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Consulta y administra la información de tu cuenta en MiniAula.
        </p>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Cargando tu perfil...</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-dashed border-red-200 bg-white p-8 text-center shadow-2xs sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            No se pudo cargar tu perfil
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

      {!loading && !error && !datosMostrados && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600 shadow-2xs">
          No se encontró información de perfil para esta cuenta.
        </div>
      )}

      {!loading && !error && datosMostrados && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-8">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <User className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-slate-900">
                {datosMostrados.nombre}
              </h2>
              <p className="truncate text-sm text-slate-600">
                {datosMostrados.email}
              </p>
              <span className="mt-1 inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium capitalize text-indigo-700">
                {datosMostrados.rol}
              </span>
            </div>
          </div>

          {feedback.mensaje && (
            <div
              role={feedback.tipo === 'error' ? 'alert' : 'status'}
              className={`mt-5 flex items-start gap-2 rounded-lg border p-3 text-sm ${
                feedback.tipo === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              {feedback.tipo === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{feedback.mensaje}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="nombre" className="text-sm font-medium text-slate-700">
                Nombre completo
              </label>
              <input
                id="nombre"
                name="nombre"
                type="text"
                autoComplete="name"
                value={form.nombre}
                onChange={handleChange}
                aria-invalid={Boolean(errores.nombre)}
                className={inputClass(errores.nombre)}
              />
              {errores.nombre && (
                <p className="mt-1 text-xs text-red-600">{errores.nombre}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                aria-invalid={Boolean(errores.email)}
                className={inputClass(errores.email)}
              />
              {errores.email && (
                <p className="mt-1 text-xs text-red-600">{errores.email}</p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={guardando}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
              >
                {guardando ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>{guardando ? 'Guardando...' : 'Guardar cambios'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

export default PerfilPage;
