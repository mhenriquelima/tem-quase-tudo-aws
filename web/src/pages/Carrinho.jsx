import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { verCarrinho, atualizarItem, removerItem } from '../api/carrinho';
import { checkout } from '../api/pedidos';
import { useToast } from '../components/Toast';
import ProdutoThumb from '../components/ProdutoThumb';
import { Alerta, Carregando, ErroCarregamento, EstadoVazio } from '../components/Feedback';
import { CartIcon, MinusIcon, PlusIcon, TrashIcon } from '../components/Icons';
import { formatarPreco, mensagemDeErro } from '../utils/formatar';

export default function Carrinho() {
  const [itens, setItens] = useState([]);
  const [total, setTotal] = useState(0);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState('');
  const [finalizando, setFinalizando] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  function carregar() {
    setCarregando(true);
    setErroCarregamento('');
    verCarrinho()
      .then((data) => {
        setItens(data.itens);
        setTotal(data.total);
      })
      .catch((err) => setErroCarregamento(mensagemDeErro(err, 'Não foi possível carregar o carrinho')))
      .finally(() => setCarregando(false));
  }

  useEffect(() => { carregar(); }, []);

  async function handleQuantidade(produtoId, quantidade) {
    if (quantidade < 1) return;
    try {
      await atualizarItem(produtoId, quantidade);
      carregar();
    } catch (err) {
      toast.erro(mensagemDeErro(err, 'Não foi possível atualizar a quantidade'));
    }
  }

  async function handleRemover(produtoId) {
    try {
      await removerItem(produtoId);
      carregar();
    } catch (err) {
      toast.erro(mensagemDeErro(err, 'Não foi possível remover o item'));
    }
  }

  async function handleCheckout() {
    setErro('');
    setFinalizando(true);
    try {
      const pedido = await checkout();
      navigate(`/pedidos/${pedido.id}`);
    } catch (err) {
      setErro(mensagemDeErro(err, 'Não foi possível finalizar o pedido'));
      setFinalizando(false);
    }
  }

  if (carregando && itens.length === 0) return <Carregando texto="Carregando carrinho..." />;
  if (erroCarregamento) return <ErroCarregamento mensagem={erroCarregamento} onRetry={carregar} />;

  if (itens.length === 0) {
    return (
      <EstadoVazio
        icone={CartIcon}
        titulo="Seu carrinho está vazio"
        texto="Adicione produtos para finalizar um pedido."
        acaoTo="/"
        acaoTexto="Ver produtos"
      />
    );
  }

  const quantidadeTotal = itens.reduce((soma, item) => soma + item.quantidade, 0);

  return (
    <div className="container-page">
      <h1 className="titulo-pagina mb-6">Carrinho</h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <ul className="flex flex-col gap-3">
          {itens.map((item) => (
            <li key={item.id} className="card flex flex-wrap items-center gap-4 p-4">
              <ProdutoThumb nome={item.nome} className="h-16 w-16 shrink-0 rounded-xl" />
              <div className="min-w-40 flex-1">
                <Link to={`/produtos/${item.produto_id}`} className="font-semibold text-stone-800 hover:text-brand-dark">
                  {item.nome}
                </Link>
                <p className="text-sm text-stone-500">{formatarPreco(item.preco)} cada</p>
              </div>

              <div className="flex items-center rounded-lg border border-stone-300">
                <button
                  aria-label={`Diminuir quantidade de ${item.nome}`}
                  onClick={() => handleQuantidade(item.produto_id, item.quantidade - 1)}
                  disabled={item.quantidade <= 1}
                  className="grid h-9 w-9 place-items-center text-stone-600 hover:text-brand-dark disabled:opacity-40"
                >
                  <MinusIcon className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-semibold">{item.quantidade}</span>
                <button
                  aria-label={`Aumentar quantidade de ${item.nome}`}
                  onClick={() => handleQuantidade(item.produto_id, item.quantidade + 1)}
                  className="grid h-9 w-9 place-items-center text-stone-600 hover:text-brand-dark"
                >
                  <PlusIcon className="h-4 w-4" />
                </button>
              </div>

              <p className="w-24 text-right font-extrabold text-brand-dark">{formatarPreco(item.subtotal)}</p>
              <button
                aria-label={`Remover ${item.nome}`}
                onClick={() => handleRemover(item.produto_id)}
                className="rounded-lg p-2 text-stone-400 transition hover:bg-red-50 hover:text-red-600"
              >
                <TrashIcon className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>

        <aside className="card h-fit p-6 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-stone-800">Resumo do pedido</h2>
          <dl className="mt-4 space-y-2 text-sm text-stone-600">
            <div className="flex justify-between"><dt>Itens</dt><dd>{quantidadeTotal}</dd></div>
            <div className="flex justify-between"><dt>Frete</dt><dd className="font-medium text-green-700">Grátis</dd></div>
          </dl>
          <div className="mt-4 flex items-end justify-between border-t border-orange-100 pt-4">
            <span className="font-semibold text-stone-700">Total</span>
            <span className="text-2xl font-extrabold text-brand-dark">{formatarPreco(total)}</span>
          </div>
          {erro && <div className="mt-4"><Alerta>{erro}</Alerta></div>}
          <button onClick={handleCheckout} disabled={finalizando} className="btn-primary mt-5 w-full py-3">
            {finalizando ? 'Finalizando...' : 'Finalizar pedido'}
          </button>
          <Link to="/" className="mt-3 block text-center text-sm font-medium text-brand-dark hover:underline">
            Continuar comprando
          </Link>
        </aside>
      </div>
    </div>
  );
}
