import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BagIcon, CartIcon, CloseIcon, MenuIcon } from './Icons';

const linkClasse = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-white/15 ${isActive ? 'bg-white/20' : ''}`;

export default function Navbar() {
  const { usuario, sair } = useAuth();
  const [aberto, setAberto] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => { setAberto(false); }, [pathname]);

  const links = (
    <>
      <NavLink to="/" end className={linkClasse}>Produtos</NavLink>
      <NavLink to="/como-fiz" className={linkClasse}>Como fiz</NavLink>
      {usuario && (
        <>
          <NavLink to="/carrinho" className={linkClasse}>
            <span className="inline-flex items-center gap-1.5"><CartIcon className="h-4 w-4" />Carrinho</span>
          </NavLink>
          <NavLink to="/pedidos" className={linkClasse}>Meus pedidos</NavLink>
        </>
      )}
      {usuario?.papel === 'admin' && <NavLink to="/admin/produtos" className={linkClasse}>Admin</NavLink>}
    </>
  );

  const conta = usuario ? (
    <>
      <span className="px-1 text-sm text-white/90">Olá, <strong className="font-semibold">{usuario.nome}</strong></span>
      <button onClick={sair} className="rounded-lg bg-brand-dark px-3 py-2 text-sm font-semibold transition hover:bg-orange-900">
        Sair
      </button>
    </>
  ) : (
    <>
      <NavLink to="/login" className={linkClasse}>Entrar</NavLink>
      <Link to="/registro" className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-brand-dark transition hover:bg-brand-light">
        Cadastrar
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-40 bg-brand text-white shadow-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3" aria-label="Principal">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/20"><BagIcon className="h-5 w-5" /></span>
          <span className="text-lg font-extrabold tracking-tight">Tem Quase Tudo</span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">{links}</div>
        <div className="hidden items-center gap-2 md:flex">{conta}</div>

        <button
          className="rounded-lg p-2 hover:bg-white/15 md:hidden"
          onClick={() => setAberto(!aberto)}
          aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={aberto}
        >
          {aberto ? <CloseIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
        </button>
      </nav>

      {aberto && (
        <div className="flex flex-col gap-1 border-t border-white/20 bg-brand px-4 pb-4 pt-2 md:hidden">
          {links}
          <div className="mt-2 flex items-center gap-2 border-t border-white/20 pt-3">{conta}</div>
        </div>
      )}
    </header>
  );
}
