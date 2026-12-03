import diagrama from '../assets/arquitetura.svg';

const COMPONENTES = [
  { titulo: 'Front-end', texto: 'React + Vite em um bucket S3 privado, entregue pelo CloudFront em HTTPS.' },
  { titulo: 'API', texto: 'Express rodando em AWS Lambda, exposta pelo API Gateway (HTTP API).' },
  { titulo: 'Dados', texto: 'DynamoDB on-demand. O checkout é uma transação que grava o pedido e debita o estoque.' },
  { titulo: 'Eventos', texto: 'EventBridge, filas SQS com DLQ e tópico SNS para o que acontece depois do pedido.' },
  { titulo: 'Infraestrutura', texto: 'Tudo definido com AWS CDK (TypeScript). Segredos no Secrets Manager.' },
];

const FLUXO = [
  'O cliente finaliza o pedido. A API grava o pedido e debita o estoque numa transação e responde na hora.',
  'A API publica o evento PedidoCriado no EventBridge.',
  'Uma fila SQS entrega o evento à Lambda de pagamento, que muda o pedido de pendente para pago.',
  'Outra fila aciona a Lambda de notificação, que avisa o cliente por e-mail via SNS.',
];

export default function ComoFiz() {
  return (
    <div className="container-page max-w-5xl!">
      <h1 className="titulo-pagina">Como eu fiz</h1>
      <p className="mt-2 max-w-2xl text-stone-600">
        A loja roda 100% serverless na AWS, com back-end orientado a eventos. Este é o desenho da infraestrutura.
      </p>

      <p className="mt-3 text-sm text-stone-500 sm:hidden">Arraste o diagrama para o lado para ver tudo.</p>

      <figure className="card mt-3 overflow-hidden sm:mt-6">
        <div className="overflow-x-auto bg-white p-2 sm:p-4">
          <img
            src={diagrama}
            alt="Diagrama da arquitetura: CloudFront e S3 entregam o front; API Gateway e Lambda atendem a API com DynamoDB; EventBridge, SQS, Lambdas e SNS tratam pagamento e notificações."
            className="mx-auto h-auto w-full min-w-176"
          />
        </div>
        <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-orange-100 bg-orange-50/60 px-4 py-3 text-sm text-stone-600">
          <span>Arquitetura serverless orientada a eventos na AWS</span>
          <a href={diagrama} target="_blank" rel="noreferrer" className="font-semibold text-brand-dark hover:underline">
            Abrir imagem em tamanho real
          </a>
        </figcaption>
      </figure>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-stone-800">Componentes</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COMPONENTES.map((c) => (
            <div key={c.titulo} className="card p-5">
              <h3 className="font-bold text-brand-dark">{c.titulo}</h3>
              <p className="mt-1 text-sm leading-relaxed text-stone-600">{c.texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-stone-800">O caminho de um pedido</h2>
        <ol className="mt-4 space-y-3">
          {FLUXO.map((passo, i) => (
            <li key={passo} className="card flex items-start gap-4 p-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">
                {i + 1}
              </span>
              <p className="pt-0.5 text-stone-700">{passo}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
