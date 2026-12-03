import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertIcon, CheckIcon } from './Icons';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [avisos, setAvisos] = useState([]);
  const contador = useRef(0);

  const mostrar = useCallback((texto, tipo) => {
    const id = ++contador.current;
    setAvisos((atuais) => [...atuais, { id, texto, tipo }]);
    setTimeout(() => setAvisos((atuais) => atuais.filter((a) => a.id !== id)), 3000);
  }, []);

  const api = useMemo(
    () => ({ sucesso: (t) => mostrar(t, 'sucesso'), erro: (t) => mostrar(t, 'erro') }),
    [mostrar],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4"
        role="status"
        aria-live="polite"
      >
        {avisos.map((a) => (
          <div
            key={a.id}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg ${
              a.tipo === 'erro' ? 'bg-red-600' : 'bg-stone-800'
            }`}
          >
            {a.tipo === 'erro' ? <AlertIcon className="h-4 w-4" /> : <CheckIcon className="h-4 w-4 text-green-400" />}
            {a.texto}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
