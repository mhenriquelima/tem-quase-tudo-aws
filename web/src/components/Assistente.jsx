import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { perguntarAssistente } from '../api/ia';
import { CloseIcon } from './Icons';
import { mensagemDeErro } from '../utils/formatar';

const SUGESTOES = ['Quais produtos ajudam a estudar?', 'Como cancelo um pedido?', 'Tem algo para presentear quem gosta de café?'];

export default function Assistente() {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensagens, setMensagens] = useState([
    { role: 'assistant', content: 'Oi! Sou o assistente da loja. Pergunte sobre produtos, estoque ou pedidos.' },
  ]);
  const fim = useRef(null);

  useEffect(() => { fim.current?.scrollIntoView({ behavior: 'smooth' }); }, [mensagens, aberto]);

  async function enviar(pergunta) {
    const p = pergunta.trim();
    if (!p || enviando) return;
    const historico = mensagens.slice(1).map(({ role, content }) => ({ role, content }));
    setMensagens((m) => [...m, { role: 'user', content: p }]);
    setTexto('');
    setEnviando(true);
    try {
      const r = await perguntarAssistente(p, historico);
      setMensagens((m) => [...m, { role: 'assistant', content: r.resposta, fontes: r.fontes?.filter((f) => f.citada) }]);
    } catch (err) {
      setMensagens((m) => [...m, { role: 'assistant', content: mensagemDeErro(err, 'Não consegui responder agora. Tente de novo.'), erro: true }]);
    } finally {
      setEnviando(false);
    }
  }

  if (!aberto) {
    return (
      <button
        onClick={() => setAberto(true)}
        aria-label="Abrir assistente da loja"
        className="fixed bottom-5 right-5 z-40 rounded-full bg-brand px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-brand-dark"
      >
        Assistente IA
      </button>
    );
  }

  return (
    <section
      aria-label="Assistente da loja"
      className="fixed bottom-5 right-5 z-40 flex h-[32rem] max-h-[80vh] w-[22rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-2xl"
    >
      <header className="flex items-center justify-between bg-brand px-4 py-3 text-white">
        <strong>Assistente da loja</strong>
        <button onClick={() => setAberto(false)} aria-label="Fechar assistente"><CloseIcon className="h-5 w-5" /></button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm" aria-live="polite">
        {mensagens.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'text-right' : ''}>
            <p className={`inline-block max-w-[90%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-left ${
              m.role === 'user' ? 'bg-brand text-white' : m.erro ? 'bg-red-50 text-red-700' : 'bg-orange-50 text-stone-800'
            }`}>
              {m.content}
            </p>
            {m.fontes?.length > 0 && (
              <p className="mt-1 text-xs text-stone-500">
                Fontes:{' '}
                {m.fontes.map((f, j) => (
                  <span key={f.n}>
                    {j > 0 && ', '}
                    {f.tipo === 'produto' ? <Link to={`/produtos/${f.id}`} className="underline" onClick={() => setAberto(false)}>{f.titulo}</Link> : f.titulo}
                  </span>
                ))}
              </p>
            )}
          </div>
        ))}
        {mensagens.length === 1 && (
          <div className="flex flex-wrap gap-2">
            {SUGESTOES.map((s) => (
              <button key={s} onClick={() => enviar(s)} className="rounded-full border border-orange-200 px-3 py-1 text-xs text-stone-700 hover:border-brand">{s}</button>
            ))}
          </div>
        )}
        {enviando && <p className="text-xs text-stone-500">Pensando...</p>}
        <div ref={fim} />
      </div>

      <div className="flex gap-2 border-t border-orange-100 p-3">
        <input
          className="input"
          value={texto}
          maxLength={500}
          placeholder="Digite sua pergunta..."
          aria-label="Pergunta ao assistente"
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && enviar(texto)}
        />
        <button className="btn-primary" onClick={() => enviar(texto)} disabled={enviando || texto.trim().length < 3}>Enviar</button>
      </div>
    </section>
  );
}
