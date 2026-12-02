<div align="center">
  <img src="landing/icons/mei-192.png" alt="Marca MEI em Dia" width="88">
  <h1>MEI em Dia</h1>
  <p><strong>Seu negócio em dia. Sua cabeça em paz.</strong></p>
  <p>Caixa, meta, limite anual e DAS em um só lugar. Um projeto para o Hack Brazil.</p>
  <a href="https://github.com/Joaovictoreth1/mei-em-dia/actions/workflows/ci.yml"><img src="https://github.com/Joaovictoreth1/mei-em-dia/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://github.com/Joaovictoreth1/mei-em-dia/actions/workflows/publish-landing.yml"><img src="https://github.com/Joaovictoreth1/mei-em-dia/actions/workflows/publish-landing.yml/badge.svg?branch=main" alt="GitHub Pages"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licença-MIT-14664e" alt="Licença MIT"></a>
  <a href="https://expo.dev/"><img src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo" alt="Expo SDK 58"></a>
  <p><a href="https://joaovictoreth1.github.io/mei-em-dia/"><strong>Testar o site</strong></a> · <a href="#rodar-localmente">Rodar localmente</a> · <a href="#pitch-em-60-segundos">Pitch</a></p>
</div>

## Da venda ao controle do ano

O MEI em Dia ajuda o microempreendedor a separar entradas e despesas, acompanhar a meta do mês e perceber cedo quando o faturamento se aproxima do teto. O site abre uma demo com dados fictícios personalizados, sem senha; o aplicativo Expo inclui uma demo de um toque com Ana Souza, confeiteira em Recife (PE).

![Abertura animada do site e galeria de exemplos de negócios](docs/media/site-abertura.webp)

Veja também a [demo do cadastro, painel, tema escuro e Pix](docs/media/site-demo.webp).

| Painel e resumo do caixa | Tema escuro | Cobrança Pix |
| --- | --- | --- |
| ![Painel com entradas e despesas](docs/media/site-painel.png) | ![Painel no tema escuro](docs/media/site-escuro.png) | ![QR Code Pix e código copia e cola](docs/media/site-pix.png) |

## O que você pode fazer

| No site | No aplicativo Expo |
| --- | --- |
| Registrar entradas e despesas em Pix ou dinheiro, filtrar categorias e conferir saldo, faturamento, meta e projeção. | Entrar na demo em um toque ou usar uma conta Supabase opcional; registrar, filtrar e compartilhar recibos de lançamentos. |
| Conferir o DAS, registrar que foi pago e acompanhar alertas aos 70%, 90% e 100% do teto. | Acompanhar a meta mensal, os alertas de limite, a guia DAS e o resumo anual. |
| Exportar todos os lançamentos em CSV ou imprimir um relatório mensal, inclusive para salvar em PDF. | Usar dados demonstrativos no dispositivo sem serviço externo. |
| Gerar um QR Code e um Pix copia e cola, usar as calculadoras abertas e pedir ao **Assistente MEI** uma análise do caixa. | Usar a experiência gerenciada pelo Expo no celular ou no navegador. |
| Instalar o PWA em navegadores compatíveis, usar o site offline após a primeira visita e alternar entre temas claro e escuro. | — |

O gerador Pix cria um código, mas **não recebe nem confirma pagamentos**. A chave é processada no navegador e não faz parte dos dados salvos. Use chaves fictícias durante a demonstração e não pague os códigos de exemplo. O registro de DAS não paga a guia. O limite anual geral de R$ 81.000 pode ser proporcional no ano de abertura; calendário, valor e regras devem ser confirmados na fonte oficial. A projeção, o assistente e os relatórios não substituem orientação contábil.

### Créditos das fotos

- [Confeitaria](https://www.pexels.com/photo/3983571/), [salão](https://www.pexels.com/photo/3993471/), [entrega](https://www.pexels.com/photo/7363192/) e [loja](https://www.pexels.com/photo/5709656/): [licença Pexels](https://www.pexels.com/license/).
- [Pagamento no balcão](https://images.unsplash.com/photo-1556742049-0cfed4f6a45d): [licença Unsplash](https://unsplash.com/license).
- [Feira Livre no Largo da Epatur, Porto Alegre](https://commons.wikimedia.org/wiki/File:Feira_Livre_(Largo_da_Epatur,_Porto_Alegre,_Brasil).jpg), Eugenio Hansen, OFS: [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).

As imagens foram recortadas e convertidas para WebP. Não são clientes nem depoimentos sobre o MEI em Dia.

## Arquitetura

```mermaid
flowchart LR
    Usuario["Microempreendedor"] --> Web["Site / PWA estático"]
    Usuario --> Expo["App Expo"]
    Pages["GitHub Pages"] --> Web
    Web --> Browser["Perfil e lançamentos no navegador"]
    Web --> Offline["Cache offline + assistente por regras"]
    Web -. "Se o proxy estiver disponível" .-> Proxy["Servidor Node"]
    Proxy --> IA["NVIDIA NIM ou outro provedor"]
    Expo --> Storage["Zustand + AsyncStorage"]
    Expo -. "Conta opcional" .-> Supabase["Supabase Auth + Postgres / RLS"]
```

- **Web:** HTML, CSS, JavaScript, Web App Manifest e Service Worker, sem build. O QR Code usa uma cópia local de `qrcode-generator` ([licença](landing/vendor/LICENSE-qrcode-generator.txt)).
- **Mobile:** Expo SDK 58, Expo Router, React Native, TypeScript, NativeWind, Zustand, TanStack Query, AsyncStorage e Expo Haptics.
- **Servidor:** Node.js, sem dependências de runtime adicionais para o site. O proxy mantém a chave de API fora do navegador.
- **Qualidade:** ESLint, Prettier e testes com Node.js; o GitHub Actions verifica instalação, tipos, testes e lint.

| Pasta | Responsabilidade |
| --- | --- |
| `landing/` | Site, regras de caixa, Pix, CSV, tema, manifest e cache offline. |
| `app/` e `src/` | Rotas Expo, componentes, sessão e serviços do app. |
| `server/` | Servidor estático e proxy opcional do Assistente MEI. |
| `supabase/` | Esquema e políticas de acesso para contas remotas. |
| `tests/` | Regras financeiras, Pix, CSV e comportamento do proxy. |

## Rodar localmente

Use Node.js 22.13+ (recomendado: Node.js 24) e npm.

### App no celular ou na web

```sh
npm ci
npx expo start
```

Abra o QR Code com um Expo Go compatível com SDK 58. Se a rede bloquear a conexão, tente `npx expo start --tunnel`. Para abrir a versão web do app, execute `npm run web`.

A demo não precisa de Supabase. Para habilitar **Já tenho uma conta**, execute `supabase/schema.sql` no SQL Editor, crie um usuário em **Authentication → Users** e configure `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` no `.env`. Não use uma chave de serviço no app. Reinicie o Expo.

### Site e PWA

```sh
node server/index.mjs
```

Abra **http://localhost:8091/**. É possível abrir `landing/index.html` direto no navegador para a demo estática, mas a instalação e o cache do PWA precisam de **HTTPS ou localhost**. Em navegadores que oferecerem a instalação, use **Instalar app** no rodapé ou a opção de instalação do navegador. O cache offline fica disponível depois que o service worker termina de salvar os arquivos na primeira visita.

### IA online opcional

```sh
cp .env.example .env
node --env-file-if-exists=.env server/index.mjs
```

Antes de iniciar, configure `API_KEY` e `AI_PROVIDER` no `.env` local ou no ambiente do servidor. Para NVIDIA NIM, use `AI_PROVIDER=nvidia`; o modelo padrão é `nvidia/nemotron-3.5-bolt-e4b`. `AI_MODEL` muda o modelo e `AI_BASE_URL` configura o endpoint de uma API `compatible`. O [arquivo de exemplo](.env.example) lista as opções sem credenciais.

O proxy encaminha a pergunta e, no painel, somente atividade, UF e indicadores resumidos. Nome, e-mail e lançamentos individuais não são enviados automaticamente. Não digite dados pessoais ou bancários. Se a IA não estiver configurada, a rede estiver indisponível ou o site estiver no GitHub Pages, o assistente responde em **Modo local**.

### GitHub Pages

Mantenha **Settings → Pages → GitHub Actions** como fonte. O workflow **Publish landing page** publica `landing/` em pushes para `main` no ambiente `github-pages`; também pode ser acionado em **Actions → Publish landing page → Run workflow**. A demo no [endereço público](https://joaovictoreth1.github.io/mei-em-dia/) não precisa de segredos e não executa o proxy Node.

## Pitch em 60 segundos

1. **Problema:** uma venda no Pix ou uma compra em dinheiro costuma ficar longe da planilha. O MEI só vê o efeito no fim do mês.
2. **Demonstração:** entre na demo, lance uma venda e mostre saldo, meta e alerta mudando juntos. Depois gere uma cobrança Pix fictícia ou exporte o caixa.
3. **Impacto:** compare o faturamento com o teto anual e confira a próxima ação no assistente, sem depender de internet para as funções principais.

## Próximos passos

- Validar os fluxos com MEIs de atividades diferentes.
- Melhorar a personalização dos relatórios e permitir selecionar o mês e o período da exportação.
- Avaliar tema escuro e exportação de arquivo CSV também no aplicativo Expo.

## Contribuir

```sh
npm ci
npm run typecheck
npm test
npm run lint
```

Veja [como contribuir](CONTRIBUTING.md). O projeto usa a [licença MIT](LICENSE).
