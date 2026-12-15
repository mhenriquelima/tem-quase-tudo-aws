import { useEffect, useState } from 'react';
import { listarProdutos, criarProduto, atualizarProduto, excluirProduto } from '../../api/products';
import { listarCategorias } from '../../api/categorias';
import { reindexarIA } from '../../api/ia';
import { useToast } from '../../components/Toast';
import { Alerta, Carregando, ErroCarregamento } from '../../components/Feedback';
import { formatarPreco, mensagemDeErro } from '../../utils/formatar';

const VAZIO = { nome: '', descricao: '', preco: '', estoque: '', categoria_id: '' };

export default function ProdutosAdmin() {
  const [produtos, setProdutos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState(VAZIO);
  const [editandoId, setEditandoId] = useState(null);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState('');
  const toast = useToast();

  async function handleReindexar() {
    try {
      const r = await reindexarIA();
      toast.sucesso(`${r.produtos_enfileirados} produtos enviados para enriquecimento`);
    } catch (err) {
      toast.erro(mensagemDeErro(err, 'Não foi possível reindexar'));
    }
  }

  function carregarInicial() {
    setCarregando(true);
    setErroCarregamento('');
    Promise.all([listarProdutos(1, 100), listarCategorias()])
      .then(([produtosData, categoriasData]) => {
        setProdutos(produtosData.itens);
        setCategorias(categoriasData);
      })
      .catch((err) => setErroCarregamento(mensagemDeErro(err, 'Não foi possível carregar os dados')))
      .finally(() => setCarregando(false));
  }

  function recarregarProdutos() {
    return listarProdutos(1, 100)
      .then((data) => setProdutos(data.itens))
      .catch((err) => setErro(mensagemDeErro(err, 'Salvo, mas não foi possível atualizar a lista')));
  }

  useEffect(() => { carregarInicial(); }, []);

  if (carregando) return <Carregando />;
  if (erroCarregamento) return <ErroCarregamento mensagem={erroCarregamento} onRetry={carregarInicial} />;

  function editar(produto) {
    setEditandoId(produto.id);
    setForm({
      nome: produto.nome,
      descricao: produto.descricao ?? '',
      preco: produto.preco,
      estoque: produto.estoque,
      categoria_id: produto.categoria_id ?? '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setForm(VAZIO);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    setSalvando(true);
    const dados = {
      ...form,
      preco: Number(form.preco),
      estoque: Number(form.estoque),
      categoria_id: form.categoria_id ? Number(form.categoria_id) : null,
    };
    try {
      if (editandoId) {
        await atualizarProduto(editandoId, dados);
        toast.sucesso('Produto atualizado');
      } else {
        await criarProduto(dados);
        toast.sucesso('Produto criado');
      }
      cancelarEdicao();
      await recarregarProdutos();
    } catch (err) {
      setErro(mensagemDeErro(err, 'Erro ao salvar produto'));
    } finally {
      setSalvando(false);
    }
  }

  async function handleExcluir(id) {
    if (!confirm('Excluir este produto?')) return;
    setErro('');
    try {
      await excluirProduto(id);
      toast.sucesso('Produto excluído');
      await recarregarProdutos();
    } catch (err) {
      setErro(mensagemDeErro(err, 'Não foi possível excluir o produto'));
    }
  }

  const nomeCategoria = (id) => categorias.find((c) => c.id === id)?.nome;

  return (
    <div className="container-page max-w-4xl!">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="titulo-pagina">Administrar produtos</h1>
        <button type="button" onClick={handleReindexar} className="btn-outline">Reindexar IA</button>
      </div>

      <form onSubmit={handleSubmit} className="card mb-8 grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <h2 className="text-lg font-bold text-stone-800 sm:col-span-2">
          {editandoId ? 'Editar produto' : 'Novo produto'}
        </h2>
        {erro && <div className="sm:col-span-2"><Alerta>{erro}</Alerta></div>}

        <div>
          <label htmlFor="nome" className="label">Nome</label>
          <input id="nome" className="input" value={form.nome}
            onChange={(e) => setForm({ ...form, nome: e.target.value })} required />
        </div>
        <div>
          <label htmlFor="categoria" className="label">Categoria</label>
          <select id="categoria" className="input" value={form.categoria_id}
            onChange={(e) => setForm({ ...form, categoria_id: e.target.value })}>
            <option value="">Sem categoria</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="preco" className="label">Preço (R$)</label>
          <input id="preco" type="number" step="0.01" min="0" className="input" value={form.preco}
            onChange={(e) => setForm({ ...form, preco: e.target.value })} required />
        </div>
        <div>
          <label htmlFor="estoque" className="label">Estoque</label>
          <input id="estoque" type="number" min="0" className="input" value={form.estoque}
            onChange={(e) => setForm({ ...form, estoque: e.target.value })} required />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="descricao" className="label">Descrição</label>
          <textarea id="descricao" rows="3" className="input" value={form.descricao}
            onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
        </div>
        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" disabled={salvando} className="btn-primary">
            {salvando ? 'Salvando...' : editandoId ? 'Salvar alterações' : 'Criar produto'}
          </button>
          {editandoId && <button type="button" onClick={cancelarEdicao} className="btn-outline">Cancelar</button>}
        </div>
      </form>

      <h2 className="mb-3 text-lg font-bold text-stone-800">Produtos cadastrados ({produtos.length})</h2>
      <ul className="flex flex-col gap-2">
        {produtos.map((p) => (
          <li
            key={p.id}
            className={`card flex flex-wrap items-center justify-between gap-3 p-4 ${editandoId === p.id ? 'ring-2 ring-brand' : ''}`}
          >
            <div>
              <p className="font-semibold text-stone-800">{p.nome}</p>
              <p className="text-sm text-stone-500">
                {formatarPreco(p.preco)} · estoque: {p.estoque}
                {nomeCategoria(p.categoria_id) && <> · {nomeCategoria(p.categoria_id)}</>}
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => editar(p)} className="btn-outline px-3 py-1.5">Editar</button>
              <button onClick={() => handleExcluir(p.id)} className="btn-danger px-3 py-1.5">Excluir</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
