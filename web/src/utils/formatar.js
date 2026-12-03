const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatarPreco = (valor) => brl.format(Number(valor) || 0);

export const formatarData = (iso) =>
  new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

export function mensagemDeErro(err, padrao) {
  return err?.response?.data?.erros?.[0]?.msg || err?.response?.data?.erro || padrao;
}
