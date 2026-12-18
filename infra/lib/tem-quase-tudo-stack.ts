import * as path from 'path';
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { SqsEventSource } from 'aws-cdk-lib/aws-lambda-event-sources';
import * as apigw from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subs from 'aws-cdk-lib/aws-sns-subscriptions';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as secrets from 'aws-cdk-lib/aws-secretsmanager';
import { Trigger } from 'aws-cdk-lib/triggers';

export interface TemQuaseTudoProps extends cdk.StackProps {
  notifyEmail?: string;
  adminEmail: string;
  seedDemo: boolean;
  frontend: 'cloudfront' | 's3' | 'externo';
  corsOrigemExterna?: string;
  modeloTexto?: string;
  modeloEmbedding?: string;
}

const API_DIR = path.join(__dirname, '../../api');
const WEB_DIST = path.join(__dirname, '../../web/dist');

const NUM = dynamodb.AttributeType.NUMBER;
const STR = dynamodb.AttributeType.STRING;

export class TemQuaseTudoStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: TemQuaseTudoProps) {
    super(scope, id, props);

    // ---------- Banco: DynamoDB on-demand ----------
    const tabela = (
      nome: string,
      pk: dynamodb.Attribute,
      gsis: { nome: string; pk: dynamodb.Attribute; sk?: dynamodb.Attribute }[] = [],
    ) => {
      const t = new dynamodb.Table(this, nome, {
        partitionKey: pk,
        billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      });
      gsis.forEach((g) =>
        t.addGlobalSecondaryIndex({
          indexName: g.nome,
          partitionKey: g.pk,
          sortKey: g.sk,
          projectionType: dynamodb.ProjectionType.ALL,
        }),
      );
      return t;
    };

    const usuarios = tabela('Usuarios', { name: 'id', type: NUM }, [{ nome: 'email-index', pk: { name: 'email', type: STR } }]);
    const categorias = tabela('Categorias', { name: 'id', type: NUM }, [{ nome: 'nome-index', pk: { name: 'nome', type: STR } }]);
    const produtos = tabela('Produtos', { name: 'id', type: NUM }, [{ nome: 'categoria-index', pk: { name: 'categoria_id', type: NUM } }]);
    const carrinhos = tabela('Carrinhos', { name: 'usuario_id', type: NUM });
    const pedidos = tabela('Pedidos', { name: 'id', type: NUM }, [
      { nome: 'usuario-index', pk: { name: 'usuario_id', type: NUM }, sk: { name: 'criado_em', type: STR } },
    ]);
    const contadores = tabela('Contadores', { name: 'nome', type: STR });
    const conhecimento = tabela('Conhecimento', { name: 'id', type: STR });

    const todasTabelas = { TBL_USUARIOS: usuarios, TBL_CATEGORIAS: categorias, TBL_PRODUTOS: produtos, TBL_CARRINHOS: carrinhos, TBL_PEDIDOS: pedidos, TBL_CONTADORES: contadores, TBL_CONHECIMENTO: conhecimento };

    // ---------- Segredos ----------
    const jwtSecret = new secrets.Secret(this, 'JwtSecret', {
      generateSecretString: { passwordLength: 48, excludePunctuation: true },
    });
    const adminSecret = new secrets.Secret(this, 'AdminSecret', {
      generateSecretString: {
        secretStringTemplate: JSON.stringify({ email: props.adminEmail }),
        generateStringKey: 'password',
        passwordLength: 16,
        excludePunctuation: true,
      },
    });

    // ---------- Eventos ----------
    const bus = new events.EventBus(this, 'Bus', { eventBusName: 'tem-quase-tudo-bus' });
    const topic = new sns.Topic(this, 'Notificacoes');
    if (props.notifyEmail) topic.addSubscription(new subs.EmailSubscription(props.notifyEmail));

    const novaFila = (nome: string) => {
      const dlq = new sqs.Queue(this, `${nome}Dlq`, { retentionPeriod: cdk.Duration.days(14) });
      return new sqs.Queue(this, `${nome}Queue`, {
        visibilityTimeout: cdk.Duration.seconds(60),
        deadLetterQueue: { queue: dlq, maxReceiveCount: 3 },
      });
    };
    const filaPagamento = novaFila('Pagamento');
    const filaNotificacao = novaFila('Notificacao');
    const filaEnriquecimento = novaFila('Enriquecimento');

    new events.Rule(this, 'RegraPedidoCriadoPagamento', {
      eventBus: bus,
      eventPattern: { source: ['tem-quase-tudo.pedidos'], detailType: ['PedidoCriado'] },
      targets: [new targets.SqsQueue(filaPagamento)],
    });
    new events.Rule(this, 'RegraNotificacoes', {
      eventBus: bus,
      eventPattern: {
        source: ['tem-quase-tudo.pedidos'],
        detailType: ['PedidoCriado', 'PagamentoAprovado', 'PedidoCancelado', 'PedidoStatusAtualizado'],
      },
      targets: [new targets.SqsQueue(filaNotificacao)],
    });

    new events.Rule(this, 'RegraProdutoEnriquecimento', {
      eventBus: bus,
      eventPattern: { source: ['tem-quase-tudo.catalogo'], detailType: ['ProdutoCriado', 'ProdutoAtualizado'] },
      targets: [new targets.SqsQueue(filaEnriquecimento)],
    });

    // ---------- Lambdas ----------
    const fn = (nome: string, entry: string, timeout = 29) =>
      new NodejsFunction(this, nome, {
        entry: path.join(API_DIR, 'src/handlers', entry),
        handler: 'handler',
        runtime: lambda.Runtime.NODEJS_22_X,
        memorySize: 512,
        timeout: cdk.Duration.seconds(timeout),
        projectRoot: API_DIR,
        depsLockFilePath: path.join(API_DIR, 'package-lock.json'),
        bundling: { minify: true, sourceMap: false, externalModules: ['@aws-sdk/*'] },
      });

    const apiFn = fn('ApiFn', 'api.js');
    const pagamentoFn = fn('PagamentoFn', 'pagamento.js', 55);
    const notificacaoFn = fn('NotificacaoFn', 'notificacao.js', 30);
    const seedFn = fn('SeedFn', 'seed.js', 120);
    const enriquecimentoFn = fn('EnriquecimentoFn', 'enriquecimento.js', 55);

    const permissaoBedrock = new iam.PolicyStatement({
      actions: ['bedrock:InvokeModel'],
      resources: ['arn:aws:bedrock:*::foundation-model/*', `arn:aws:bedrock:*:${this.account}:inference-profile/*`],
    });
    for (const f of [enriquecimentoFn, apiFn]) {
      f.addToRolePolicy(permissaoBedrock);
      if (props.modeloTexto) f.addEnvironment('BEDROCK_MODELO_TEXTO', props.modeloTexto);
      if (props.modeloEmbedding) f.addEnvironment('BEDROCK_MODELO_EMBEDDING', props.modeloEmbedding);
    }

    const liga = (f: lambda.Function, chaves: (keyof typeof todasTabelas)[]) =>
      chaves.forEach((k) => {
        f.addEnvironment(k, todasTabelas[k].tableName);
        todasTabelas[k].grantReadWriteData(f);
      });

    liga(apiFn, Object.keys(todasTabelas) as (keyof typeof todasTabelas)[]);
    liga(pagamentoFn, ['TBL_PEDIDOS']);
    liga(enriquecimentoFn, ['TBL_PRODUTOS', 'TBL_CATEGORIAS']);
    liga(seedFn, ['TBL_USUARIOS', 'TBL_CATEGORIAS', 'TBL_PRODUTOS', 'TBL_CONTADORES']);

    for (const f of [apiFn, pagamentoFn, enriquecimentoFn]) {
      f.addEnvironment('BUS_NAME', bus.eventBusName);
      bus.grantPutEventsTo(f);
    }
    apiFn.addEnvironment('JWT_SECRET_ARN', jwtSecret.secretArn);
    jwtSecret.grantRead(apiFn);

    seedFn.addEnvironment('ADMIN_SECRET_ARN', adminSecret.secretArn);
    seedFn.addEnvironment('SEED_DEMO', String(props.seedDemo));
    adminSecret.grantRead(seedFn);

    notificacaoFn.addEnvironment('TOPIC_ARN', topic.topicArn);
    topic.grantPublish(notificacaoFn);

    pagamentoFn.addEventSource(new SqsEventSource(filaPagamento, { batchSize: 5, reportBatchItemFailures: true }));
    notificacaoFn.addEventSource(new SqsEventSource(filaNotificacao, { batchSize: 5, reportBatchItemFailures: true }));
    enriquecimentoFn.addEventSource(
      new SqsEventSource(filaEnriquecimento, { batchSize: 1, maxConcurrency: 2, reportBatchItemFailures: true }),
    );

    // ---------- Front: S3 privado + CloudFront (planos B: S3 website ou hospedagem externa) ----------
    let siteBucket: s3.Bucket | undefined;
    let cdn: cloudfront.Distribution | undefined;
    let lojaUrl: string | undefined;
    const origens = ['http://localhost:5173'];

    if (props.frontend === 'externo') {
      if (props.corsOrigemExterna) origens.push(...props.corsOrigemExterna.split(','));
    } else if (props.frontend === 's3') {
      siteBucket = new s3.Bucket(this, 'SiteBucket', {
        websiteIndexDocument: 'index.html',
        websiteErrorDocument: 'index.html',
        publicReadAccess: true,
        blockPublicAccess: new s3.BlockPublicAccess({
          blockPublicAcls: false,
          blockPublicPolicy: false,
          ignorePublicAcls: false,
          restrictPublicBuckets: false,
        }),
        removalPolicy: cdk.RemovalPolicy.DESTROY,
        autoDeleteObjects: true,
      });
      lojaUrl = siteBucket.bucketWebsiteUrl;
      origens.push(lojaUrl);
    } else {
      siteBucket = new s3.Bucket(this, 'SiteBucket', {
        blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
        autoDeleteObjects: true,
      });
      const origemSite = origins.S3BucketOrigin.withOriginAccessControl(siteBucket);
      // páginas GEO mudam quando o catálogo muda: cache curto evita depender de invalidação
      const cacheGeo = new cloudfront.CachePolicy(this, 'GeoCache', {
        defaultTtl: cdk.Duration.minutes(5),
        minTtl: cdk.Duration.seconds(0),
        maxTtl: cdk.Duration.hours(1),
        enableAcceptEncodingGzip: true,
        enableAcceptEncodingBrotli: true,
      });
      const comportamentoGeo = {
        origin: origemSite,
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cacheGeo,
      };
      cdn = new cloudfront.Distribution(this, 'Cdn', {
        defaultRootObject: 'index.html',
        defaultBehavior: {
          origin: origemSite,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        },
        additionalBehaviors: {
          '/p/*': comportamentoGeo,
          '/sitemap.xml': comportamentoGeo,
          '/llms.txt': comportamentoGeo,
          '/robots.txt': comportamentoGeo,
        },
      });
      lojaUrl = `https://${cdn.distributionDomainName}`;
      origens.push(lojaUrl);
    }

    // ---------- GEO: páginas de produto estáticas para agentes de IA ----------
    if (siteBucket && lojaUrl) {
      const filaGeo = novaFila('Geo');
      new events.Rule(this, 'RegraGeo', {
        eventBus: bus,
        eventPattern: {
          source: ['tem-quase-tudo.catalogo'],
          detailType: ['ProdutoCriado', 'ProdutoAlterado', 'ProdutoEnriquecido', 'ProdutoRemovido'],
        },
        targets: [new targets.SqsQueue(filaGeo)],
      });
      const geoFn = fn('GeoFn', 'geo.js', 55);
      liga(geoFn, ['TBL_PRODUTOS', 'TBL_CATEGORIAS']);
      geoFn.addEnvironment('SITE_BUCKET', siteBucket.bucketName);
      geoFn.addEnvironment('SITE_URL', lojaUrl);
      siteBucket.grantReadWrite(geoFn);
      geoFn.addEventSource(new SqsEventSource(filaGeo, { batchSize: 1, maxConcurrency: 2, reportBatchItemFailures: true }));
    }

    // ---------- API HTTP ----------
    const httpApi = new apigw.HttpApi(this, 'HttpApi', {
      corsPreflight: {
        allowOrigins: origens,
        allowMethods: [apigw.CorsHttpMethod.ANY],
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });
    httpApi.addRoutes({
      path: '/{proxy+}',
      methods: [apigw.HttpMethod.ANY],
      integration: new HttpLambdaIntegration('ApiIntegration', apiFn),
    });
    apiFn.addEnvironment('CORS_ORIGIN', origens.join(','));

    // assistente e busca chamam o Bedrock (custo por requisição): limita a taxa para evitar abuso
    const estagio = httpApi.defaultStage?.node.defaultChild as apigw.CfnStage;
    estagio.defaultRouteSettings = { throttlingRateLimit: 10, throttlingBurstLimit: 20 };

    if (siteBucket) {
      new s3deploy.BucketDeployment(this, 'DeploySite', {
        sources: [
          s3deploy.Source.asset(WEB_DIST),
          s3deploy.Source.jsonData('config.json', { apiUrl: `${httpApi.apiEndpoint}/api` }),
          s3deploy.Source.data('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${lojaUrl}/sitemap.xml\n`),
        ],
        destinationBucket: siteBucket,
        // não apagar o que a GeoFn gera em runtime
        exclude: ['p/*', 'sitemap.xml', 'llms.txt'],
        ...(cdn ? { distribution: cdn, distributionPaths: ['/*'] } : {}),
      });
      new cdk.CfnOutput(this, 'LojaUrl', { value: lojaUrl! });
    }

    // ---------- Seed (admin + dados de exemplo) no deploy ----------
    const seed = new Trigger(this, 'Seed', {
      handler: seedFn,
      executeAfter: [...Object.values(todasTabelas), adminSecret, seedFn.role!],
    });
    seed.node.addDependency(seedFn);

    // ---------- Saídas ----------
    new cdk.CfnOutput(this, 'ApiUrl', { value: `${httpApi.apiEndpoint}/api` });
    new cdk.CfnOutput(this, 'AdminSecretArn', { value: adminSecret.secretArn });
  }
}
