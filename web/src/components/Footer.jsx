import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="mt-12 border-t border-orange-100 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-stone-500 sm:flex-row">
        <p><strong className="text-brand-dark">Tem Quase Tudo</strong> · projeto do Bootcamp, rodando serverless na AWS</p>
        <Link to="/como-fiz" className="font-medium text-brand-dark hover:underline">Veja a arquitetura</Link>
      </div>
    </footer>
  );
}
