# Como contribuir

1. Use Node.js 22.13+ (Node 24 recomendado) e instale com `npm ci`.
2. Crie uma branch a partir de `main`. Prefira mudanças pequenas e commits convencionais, como `feat: adiciona filtro`.
3. Rode `npm run typecheck`, `npm test` e `npm run lint` antes de abrir o PR. Para formatar arquivos específicos, use `npx prettier --write caminho/do/arquivo`.
4. Descreva a motivação, como testar e o que ficou de fora. Em mudanças de interface, confira desktop e celular.

Use apenas dados fictícios na demo, nos testes e nas imagens. Nunca inclua chaves de API, chaves Pix reais ou arquivos `.env`. Confirme que mudanças de Expo mantêm as versões compatíveis e que mudanças em `landing/` funcionam em um subdiretório estático do GitHub Pages.

Contribuições seguem a [licença MIT](LICENSE).
