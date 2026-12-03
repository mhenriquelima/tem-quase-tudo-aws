import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { meusPedidos } from '../api/pedidos';
import StatusBadge from '../components/StatusBadge';
import { Carregando, ErroCarregamento, EstadoVazio } from '../components/Feedback';
import { ReceiptIcon } from '../components/Icons';
import { formatarData, formatarPreco, mensagemDeErro } from '../utils/formatar';

export default function Pedidos() {
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  function carregar() {
    setCarregando(true);
    setErro('');
    meusPedidos()
      .then(setPedidos)
      .catch((err) => setErro(mensagemDeErro(err, 'Não foi possível carregar os pedidos')))
      .finally(() => setCarregando(false));
  }

  useEffect(() => { carregar(); }, []);

  if (carregando) return <Carregando texto="Carregando pedidos..." />;
  if (erro) return <ErroCarregamento mensagem={erro} onRetry={carregar} />;

  if (pedidos.length === 0) {
    return (
      <EstadoVazio
        icone={ReceiptIcon}
        titulo="Você ainda não fez nenhum pedido"
        texto="Quando finalizar uma compra, ela aparece aqui."
        acaoTo="/"
        acaoTexto="Ver produtos"
      />
    );
  }

  return (
    <div className="container-page max-w-3xl!">
      <h1 className="titulo-pagina mb-6">Meus pedidos</h1>
      <ul className="flex flex-col gap-3">
        {pedidos.map((p) => (
          <li key={p.id}>
            <Link
              to={`/pedidos/${p.id}`}
              className="card flex flex-wrap items-center justify-between gap-3 p-4 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md"
            >
              <div>
                <p className="font-bold text-stone-800">Pedido #{p.id}</p>
                <p className="text-sm text-stone-500">{formatarData(p.criado_em)}</p>
              </div>
              <StatusBadge status={p.status} />
              <p className="text-lg font-extrabold text-brand-dark">{formatarPreco(p.total)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
