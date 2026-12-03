import { Link } from 'react-router-dom';
import { AlertIcon } from './Icons';

export function Carregando({ texto = 'Carregando...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-stone-500" role="status">
      <span className="h-8 w-8 animate-spin rounded-full border-4 border-brand-light border-t-brand" />
      <p className="text-sm">{texto}</p>
    </div>
  );
}

export function ErroCarregamento({ mensagem, onRetry }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-20 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-red-50 text-red-500">
        <AlertIcon className="h-6 w-6" />
      </span>
      <p className="text-stone-700">{mensagem}</p>
      {onRetry && <button onClick={onRetry} className="btn-outline">Tentar novamente</button>}
    </div>
  );
}

export function EstadoVazio({ icone: Icone, titulo, texto, acaoTexto, acaoTo }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-20 text-center">
      {Icone && (
        <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-light text-brand-dark">
          <Icone className="h-8 w-8" />
        </span>
      )}
      <h2 className="text-xl font-bold text-stone-800">{titulo}</h2>
      {texto && <p className="text-stone-500">{texto}</p>}
      {acaoTo && <Link to={acaoTo} className="btn-primary mt-2">{acaoTexto}</Link>}
    </div>
  );
}

export function Alerta({ children }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
