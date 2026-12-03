# Tem Quase Tudo - front

React 19 + Vite + Tailwind. SPA com `HashRouter`.

```bash
cp .env.example .env
npm ci
npm run dev
npm run build
```

Em producao (S3 + CloudFront) a URL da API vem de `/config.json`, gerado pelo CDK no deploy. Localmente usa `VITE_API_URL`. Veja o README da raiz.
