export default function ProdutoThumb({ nome = '', className = '' }) {
  const inicial = nome.trim().charAt(0).toUpperCase() || '?';
  return (
    <div
      className={`relative grid place-items-center overflow-hidden bg-linear-to-br from-brand-light via-orange-100 to-orange-200 ${className}`}
      aria-hidden="true"
    >
      <span className="select-none text-5xl font-black text-brand-dark/40">{inicial}</span>
      <span className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/30" />
      <span className="absolute -bottom-8 -left-4 h-24 w-24 rounded-full bg-brand/10" />
    </div>
  );
}
