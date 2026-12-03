import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Alerta } from '../components/Feedback';
import { BagIcon } from '../components/Icons';
import { mensagemDeErro } from '../utils/formatar';

export default function Login() {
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
      await entrar(email, senha);
      navigate('/');
    } catch (err) {
      setErro(
        err.response?.status === 401
          ? 'E-mail ou senha inválidos'
          : mensagemDeErro(err, 'Não foi possível entrar. Tente novamente.'),
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="container-page max-w-md!">
      <form onSubmit={handleSubmit} className="card p-6 sm:p-8">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand text-white shadow-sm">
          <BagIcon className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-center text-2xl font-extrabold text-brand-dark">Entrar</h1>
        <p className="mb-6 mt-1 text-center text-sm text-stone-500">Acesse sua conta para comprar</p>

        {erro && <div className="mb-4"><Alerta>{erro}</Alerta></div>}

        <label htmlFor="email" className="label">E-mail</label>
        <input id="email" type="email" autoComplete="email" placeholder="voce@email.com" value={email}
          onChange={(e) => setEmail(e.target.value)} className="input mb-4" required />

        <label htmlFor="senha" className="label">Senha</label>
        <input id="senha" type="password" autoComplete="current-password" placeholder="Sua senha" value={senha}
          onChange={(e) => setSenha(e.target.value)} className="input mb-6" required />

        <button type="submit" disabled={enviando} className="btn-primary w-full py-2.5">
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
        <p className="mt-4 text-center text-sm text-stone-600">
          Não tem conta? <Link to="/registro" className="font-semibold text-brand-dark hover:underline">Cadastre-se</Link>
        </p>
      </form>
    </div>
  );
}
