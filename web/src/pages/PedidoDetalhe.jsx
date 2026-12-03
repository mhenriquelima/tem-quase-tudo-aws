import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { detalhePedido, cancelarPedido } from '../api/pedidos';
import StatusBadge from '../components/StatusBadge';
import { Alerta, Carregando, ErroCarregamento } from '../components/Feedback';
import { ArrowLeftIcon, CheckIcon } from '../components/Icons';
import { formatarData, formatarPreco, mensagemDeErro } from '../utils/formatar';

const ETAPAS = [
  { chave: 'pendente', titulo: 'Pedido recebido' },
  { chave: 'pago', titulo: 'Pagamento aprovado' },
  { chave: 'enviado', titulo: 'Enviado' },
];

function Etapas({ status }) {
  const atual = ETAPAS.findIndex((e) => e.chave === status);
  return (
    <ol className="flex items-start">
      {ETAPAS.map((etapa, i) => {
        const concluida = i < atual || (i === atual && status === 'enviado');
        const ativa = i === atual;
        return (
          <li key={etapa.chave} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && (
              <span className={`absolute right-1/2 top-4 h-0.5 w-full ${i <= atual ? 'bg-brand' : 'bg-stone-200'}`} />
            )}
            <span
              className={`relative z-10 grid h-8 w-8 place-items-center rounded-full border-2 text-sm font-bold ${
                concluida
                  ? 'border-brand bg-brand text-white'
                  : ativa
                    ? 'border-brand bg-white text-brand-dark'
                    : 'border-stone-200 bg-white text-stone-400'
              }`}
            >
              {concluida ? <CheckIcon className="h-4 w-4" /> : i + 1}
            </span>
            <span className={`mt-2 text-xs font-medium sm:text-sm ${i <= atual ? 'text-stone-800' : 'text-stone-400'}`}>
              {etapa.titulo}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function PedidoDetalhe() {
  const { id } = useParams();
  const [pedido, setPedido] = useState(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState('');
  const [cancelando, setCancelando] = useState(false);

  function carregar() {
    setCarregando(true);
    setErroCarregamento('');
    detalhePedido(id)
      .then(setPedido)
      .catch((err) => setErroCarregamento(mensagemDeErro(err, 'Não foi possível carregar o pedido')))
      .finally(() => setCarregando(false));
  }

  useEffect(() => { carregar(); }, [id]);

  useEffect(() => {
    if (pedido?.status !== 'pendente') return undefined;
    let tentativas = 0;
    const timer = setInterval(async () => {
      tentativas += 1;
      try {
        setPedido(await detalhePedido(id));
      } catch {
        // tenta de novo no próximo ciclo
      }
      if (tentativas >= 10) clearInterval(timer);
    }, 3000);
    return () => clearInterval(timer);
  }, [pedido?.status, id]);

  async function handleCancelar() {
    if (!confirm('Cancelar este pedido?')) return;
    setErro('');
    setCancelando(true);
    try {
      await cancelarPedido(id);
      carregar();
    } catch (err) {
      setErro(mensagemDeErro(err, 'Não foi possível cancelar'));
    } finally {
      setCancelando(false);
    }
  }

  if (carregando && !pedido) return <Carregando texto="Carregando pedido..." />;
  if (erroCarregamento) return <ErroCarregamento mensagem={erroCarregamento} onRetry={carregar} />;
  if (!pedido) return null;

  const podeCancelar = !['enviado', 'cancelado'].includes(pedido.status);
  const cancelado = pedido.status === 'cancelado';

  return (
    <div className="container-page max-w-3xl!">
      <Link to="/pedidos" className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-brand-dark hover:underline">
        <ArrowLeftIcon className="h-4 w-4" /> Meus pedidos
      </Link>

      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-brand-dark">Pedido #{pedido.id}</h1>
            {pedido.criado_em && <p className="text-sm text-stone-500">{formatarData(pedido.criado_em)}</p>}
          </div>
          <StatusBadge status={pedido.status} />
        </div>

        <div className="mt-6">
          {cancelado ? <Alerta>Este pedido foi cancelado.</Alerta> : <Etapas status={pedido.status} />}
        </div>

        {pedido.status === 'pendente' && (
          <p className="mt-4 flex items-center gap-2 text-sm text-stone-500">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-brand-light border-t-brand" />
            Processando o pagamento. Esta página atualiza sozinha.
          </p>
        )}

        <ul className="mt-6 divide-y divide-orange-100 border-y border-orange-100">
          {pedido.itens.map((item) => (
            <li key={item.produto_id} className="flex justify-between gap-4 py-3">
              <span>
                {item.nome} <span className="text-stone-500">× {item.quantidade}</span>
              </span>
              <span className="font-semibold">{formatarPreco(item.subtotal)}</span>
            </li>
          ))}
        </ul>

        {erro && <div className="mt-4"><Alerta>{erro}</Alerta></div>}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-lg">
            Total <strong className="ml-1 text-2xl font-extrabold text-brand-dark">{formatarPreco(pedido.total)}</strong>
          </p>
          {podeCancelar && (
            <button onClick={handleCancelar} disabled={cancelando} className="btn-danger">
              {cancelando ? 'Cancelando...' : 'Cancelar pedido'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
