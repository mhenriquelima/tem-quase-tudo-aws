import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registro } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { Alerta } from '../components/Feedback';
import { BagIcon } from '../components/Icons';
import { mensagemDeErro } from '../utils/formatar';

export default function Registro() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const { entrar } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      await registro(nome, email, senha);
    } catch (err) {
      setErro(mensagemDeErro(err, 'Não foi possível criar a conta'));
      setEnviando(false);
      return;
    }
    try {
      await entrar(email, senha);
      navigate('/');
    } catch {
      navigate('/login');
    }
  }

  return (
    <div className="container-page max-w-md!">
      <form onSubmit={handleSubmit} className="card p-6 sm:p-8">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand text-white shadow-sm">
          <BagIcon className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-center text-2xl font-extrabold text-brand-dark">Criar conta</h1>
        <p className="mb-6 mt-1 text-center text-sm text-stone-500">Leva menos de um minuto</p>

        {erro && <div className="mb-4"><Alerta>{erro}</Alerta></div>}

        <label htmlFor="nome" className="label">Nome</label>
        <input id="nome" type="text" autoComplete="name" placeholder="Seu nome" value={nome}
          onChange={(e) => setNome(e.target.value)} className="input mb-4" required />

        <label htmlFor="email" className="label">E-mail</label>
        <input id="email" type="email" autoComplete="email" placeholder="voce@email.com" value={email}
          onChange={(e) => setEmail(e.target.value)} className="input mb-4" required />

        <label htmlFor="senha" className="label">Senha</label>
        <input id="senha" type="password" autoComplete="new-password" placeholder="Mínimo de 6 caracteres" value={senha}
          onChange={(e) => setSenha(e.target.value)} className="input mb-6" minLength={6} required />

        <button type="submit" disabled={enviando} className="btn-primary w-full py-2.5">
          {enviando ? 'Criando conta...' : 'Cadastrar'}
        </button>
        <p className="mt-4 text-center text-sm text-stone-600">
          Já tem conta? <Link to="/login" className="font-semibold text-brand-dark hover:underline">Entrar</Link>
        </p>
      </form>
    </div>
  );
}
