import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { buscarProduto } from '../api/products';
import { adicionarItem } from '../api/carrinho';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import ProdutoThumb from '../components/ProdutoThumb';
import { Carregando, ErroCarregamento, EstadoVazio } from '../components/Feedback';
import { ArrowLeftIcon, BoxIcon, CartIcon, MinusIcon, PlusIcon } from '../components/Icons';
import { formatarPreco, mensagemDeErro } from '../utils/formatar';

export default function ProdutoDetalhe() {
  const { id } = useParams();
  const [produto, setProduto] = useState(null);
  const [quantidade, setQuantidade] = useState(1);
  const [enviando, setEnviando] = useState(false);
  const [erroCarregamento, setErroCarregamento] = useState('');
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  function carregar() {
    setProduto(null);
    setErroCarregamento('');
    buscarProduto(id)
      .then(setProduto)
      .catch((err) => {
        if (err.response?.status === 404) return setProduto(false);
        setErroCarregamento(mensagemDeErro(err, 'Não foi possível carregar o produto'));
      });
  }

  useEffect(() => { carregar(); }, [id]);

  async function handleAdicionar() {
    if (!usuario) return navigate('/login');
    setEnviando(true);
    try {
      await adicionarItem(produto.id, quantidade);
      toast.sucesso('Adicionado ao carrinho');
    } catch (err) {
      toast.erro(mensagemDeErro(err, 'Não foi possível adicionar ao carrinho'));
    } finally {
      setEnviando(false);
    }
  }

  if (erroCarregamento) return <ErroCarregamento mensagem={erroCarregamento} onRetry={carregar} />;
  if (produto === null) return <Carregando texto="Carregando produto..." />;
  if (produto === false) {
    return <EstadoVazio icone={BoxIcon} titulo="Produto não encontrado" acaoTo="/" acaoTexto="Voltar aos produtos" />;
  }

  const semEstoque = produto.estoque <= 0;
  const maximo = Math.max(produto.estoque, 1);

  return (
    <div className="container-page">
      <Link to="/" className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-brand-dark hover:underline">
        <ArrowLeftIcon className="h-4 w-4" /> Voltar aos produtos
      </Link>

      <div className="card grid gap-8 overflow-hidden md:grid-cols-2">
        <ProdutoThumb nome={produto.nome} className="min-h-64 md:min-h-96" />

        <div className="flex flex-col p-6 md:py-10 md:pr-10 md:pl-2">
          <h1 className="text-3xl font-extrabold text-stone-900">{produto.nome}</h1>
          <p className="mt-4 text-3xl font-extrabold text-brand-dark">{formatarPreco(produto.preco)}</p>

          <span
            className={`mt-3 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              semEstoque ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
            }`}
          >
            {semEstoque ? 'Sem estoque' : `${produto.estoque} em estoque`}
          </span>

          {produto.descricao && <p className="mt-5 leading-relaxed text-stone-600">{produto.descricao}</p>}

          {produto.ia && (
            <div className="mt-4 rounded-xl bg-orange-50 p-4 text-sm text-stone-700">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-brand-dark">Resumo gerado por IA</p>
              <p>{produto.ia.descricao}</p>
              {produto.ia.publico && <p className="mt-2"><strong>Para quem:</strong> {produto.ia.publico}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {produto.ia.tags?.map((t) => (
                  <span key={t} className="rounded-full border border-orange-200 bg-white px-2.5 py-0.5 text-xs">{t}</span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-8">
            <div className="flex items-center rounded-lg border border-stone-300 bg-white">
              <button
                type="button"
                aria-label="Diminuir quantidade"
                onClick={() => setQuantidade(Math.max(1, quantidade - 1))}
                disabled={semEstoque}
                className="grid h-10 w-10 place-items-center text-stone-600 hover:text-brand-dark disabled:opacity-40"
              >
                <MinusIcon className="h-4 w-4" />
              </button>
              <span className="w-10 text-center font-semibold" aria-live="polite">{quantidade}</span>
              <button
                type="button"
                aria-label="Aumentar quantidade"
                onClick={() => setQuantidade(Math.min(maximo, quantidade + 1))}
                disabled={semEstoque}
                className="grid h-10 w-10 place-items-center text-stone-600 hover:text-brand-dark disabled:opacity-40"
              >
                <PlusIcon className="h-4 w-4" />
              </button>
            </div>
            <button onClick={handleAdicionar} disabled={semEstoque || enviando} className="btn-primary px-6 py-2.5">
              <CartIcon className="h-4 w-4" />
              {usuario ? (enviando ? 'Adicionando...' : 'Adicionar ao carrinho') : 'Entrar para comprar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
