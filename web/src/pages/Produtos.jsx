import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listarProdutos } from '../api/products';
import { buscarSemantico } from '../api/ia';
import { listarCategorias } from '../api/categorias';
import { adicionarItem } from '../api/carrinho';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import ProdutoThumb from '../components/ProdutoThumb';
import { ErroCarregamento, EstadoVazio } from '../components/Feedback';
import { BoxIcon, CartIcon, SearchIcon } from '../components/Icons';
import { formatarPreco, mensagemDeErro } from '../utils/formatar';

function EsqueletoCard() {
  return (
    <div className="card animate-pulse overflow-hidden">
      <div className="h-28 bg-orange-100 sm:h-36" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 rounded bg-orange-100" />
        <div className="h-5 w-1/3 rounded bg-orange-100" />
        <div className="h-9 rounded-lg bg-orange-100" />
      </div>
    </div>
  );
}

function Chip({ ativo, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition ${
        ativo
          ? 'border-brand bg-brand text-white shadow-sm'
          : 'border-orange-200 bg-white text-stone-700 hover:border-brand hover:text-brand-dark'
      }`}
    >
      {children}
    </button>
  );
}

export default function Produtos() {
  const [produtos, setProdutos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [textoBusca, setTextoBusca] = useState('');
  const [busca, setBusca] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [inteligente, setInteligente] = useState(true);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [adicionando, setAdicionando] = useState(null);
  const { usuario } = useAuth();
  const toast = useToast();

  useEffect(() => {
    listarCategorias().then(setCategorias).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setBusca(textoBusca.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [textoBusca]);

  function carregar() {
    setCarregando(true);
    setErro('');
    const requisicao = inteligente && busca
      ? buscarSemantico(busca, 12, categoriaId || undefined)
      : listarProdutos(page, 12, { busca: busca || undefined, categoria_id: categoriaId || undefined });
    requisicao
      .then((data) => {
        setProdutos(data.itens ?? data.dados ?? data);
        setTotalPaginas(data.totalPaginas ?? 1);
      })
      .catch((err) => setErro(mensagemDeErro(err, 'Não foi possível carregar os produtos')))
      .finally(() => setCarregando(false));
  }

  useEffect(() => { carregar(); }, [page, busca, categoriaId, inteligente]);

  function handleCategoria(valor) {
    setPage(1);
    setCategoriaId(valor);
  }

  async function handleAdicionar(produto) {
    setAdicionando(produto.id);
    try {
      await adicionarItem(produto.id, 1);
      toast.sucesso(`${produto.nome} adicionado ao carrinho`);
    } catch (err) {
      toast.erro(mensagemDeErro(err, 'Não foi possível adicionar ao carrinho'));
    } finally {
      setAdicionando(null);
    }
  }

  return (
    <div className="container-page">
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-brand to-brand-dark px-6 py-10 text-white shadow-lg sm:px-10 sm:py-14">
        <span className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
        <span className="absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/10" />
        <div className="relative max-w-xl">
          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">Tem quase tudo o que você procura</h1>
          <p className="mt-3 text-white/90">Encontre produtos, monte o carrinho e finalize o pedido em poucos cliques.</p>
          <div className="relative mt-6">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              placeholder={inteligente ? 'Descreva o que procura, ex.: presente para quem gosta de café' : 'Buscar produtos pelo nome...'}
              aria-label="Buscar produtos"
              value={textoBusca}
              onChange={(e) => setTextoBusca(e.target.value)}
              className="w-full rounded-xl border-0 bg-white py-3 pl-11 pr-4 text-stone-800 shadow-md outline-none placeholder:text-stone-400 focus:ring-4 focus:ring-white/40"
            />
          </div>
          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm text-white/90">
            <input type="checkbox" checked={inteligente} onChange={(e) => { setPage(1); setInteligente(e.target.checked); }} />
            Busca inteligente (IA)
          </label>
        </div>
      </section>

      {categorias.length > 0 && (
        <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2" role="group" aria-label="Categorias">
          <Chip ativo={categoriaId === ''} onClick={() => handleCategoria('')}>Todas</Chip>
          {categorias.map((c) => (
            <Chip key={c.id} ativo={String(c.id) === String(categoriaId)} onClick={() => handleCategoria(String(c.id))}>
              {c.nome}
            </Chip>
          ))}
        </div>
      )}

      <div className="mt-6">
        {carregando && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => <EsqueletoCard key={i} />)}
          </div>
        )}

        {!carregando && erro && <ErroCarregamento mensagem={erro} onRetry={carregar} />}

        {!carregando && !erro && produtos.length === 0 && (
          <EstadoVazio
            icone={BoxIcon}
            titulo="Nenhum produto encontrado"
            texto="Tente outra busca ou escolha uma categoria diferente."
          />
        )}

        {!carregando && !erro && produtos.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {produtos.map((p) => (
                <article key={p.id} className="card group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-md">
                  <Link to={`/produtos/${p.id}`} aria-label={`Ver ${p.nome}`}>
                    <ProdutoThumb nome={p.nome} className="h-28 transition group-hover:brightness-105 sm:h-36" />
                  </Link>
                  <div className="flex flex-1 flex-col p-4">
                    <Link to={`/produtos/${p.id}`} className="font-semibold leading-snug text-stone-800 hover:text-brand-dark">
                      {p.nome}
                    </Link>
                    {p.ia?.tags?.length > 0 && <p className="mt-1 text-xs text-stone-500">{p.ia.tags.slice(0, 3).join(' · ')}</p>}
                    <p className="mt-1 text-xl font-extrabold text-brand-dark">{formatarPreco(p.preco)}</p>
                    {p.estoque === 0 && <span className="mt-1 text-xs font-medium text-red-600">Esgotado</span>}
                    {p.estoque > 0 && p.estoque <= 5 && (
                      <span className="mt-1 text-xs font-medium text-amber-700">Últimas {p.estoque} unidades</span>
                    )}
                    <div className="mt-auto pt-4">
                      {usuario ? (
                        <button
                          onClick={() => handleAdicionar(p)}
                          disabled={p.estoque === 0 || adicionando === p.id}
                          className="btn-primary w-full"
                        >
                          <CartIcon className="h-4 w-4" />
                          {adicionando === p.id ? 'Adicionando...' : 'Adicionar'}
                        </button>
                      ) : (
                        <Link to="/login" className="btn-outline w-full">Entre para comprar</Link>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {totalPaginas > 1 && (
              <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Paginação">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-outline">Anterior</button>
                <span className="text-sm text-stone-600">Página <strong>{page}</strong> de {totalPaginas}</span>
                <button disabled={page >= totalPaginas} onClick={() => setPage(page + 1)} className="btn-outline">Próxima</button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
