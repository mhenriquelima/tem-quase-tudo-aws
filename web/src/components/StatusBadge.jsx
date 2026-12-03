const ESTILOS = {
  pendente: { classe: 'bg-amber-100 text-amber-800', ponto: 'bg-amber-500' },
  pago: { classe: 'bg-green-100 text-green-800', ponto: 'bg-green-500' },
  enviado: { classe: 'bg-blue-100 text-blue-800', ponto: 'bg-blue-500' },
  cancelado: { classe: 'bg-red-100 text-red-800', ponto: 'bg-red-500' },
};

export default function StatusBadge({ status }) {
  const estilo = ESTILOS[status] ?? { classe: 'bg-stone-100 text-stone-700', ponto: 'bg-stone-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${estilo.classe}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${estilo.ponto}`} />
      {status}
    </span>
  );
}
