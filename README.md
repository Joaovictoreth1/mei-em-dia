# MEI em Dia

MVP do Hack Brazil para microempreendedores individuais. Acompanhe o caixa, o faturamento anual e o registro do DAS sem depender de planilhas. A demo apresenta Ana Souza, confeiteira em Recife (PE), e funciona sem conta ou credenciais.

## Rodar agora

Use Node.js 22.13+ (recomendado: Node.js 24), npm e o Expo Go compatível com o SDK 58.

```sh
npm ci
npx expo start
```

Abra o QR code no Expo Go no Android ou na câmera do iPhone, com o computador e o celular na mesma rede. Se a rede bloquear o acesso, tente `npx expo start --tunnel`. A versão do Expo Go instalada precisa suportar o SDK 58; se sua loja ainda tiver outra versão, use a opção web abaixo.

Para usar no navegador:

```sh
npx expo start --web
```

Abra o endereço mostrado no terminal. Depois que o app carregar, o cenário demo não depende de chamadas externas. Os lançamentos e o estado do DAS do modo demo ficam salvos neste dispositivo ou navegador.

## Caminho da demo

1. Toque em **Entrar como Usuário Demo**. Veja o saldo do mês e o consumo do teto anual.
2. Em **Nova transação**, digite `18000` no valor (a máscara mostra **R$ 180,00**), informe “Encomenda de brigadeiros” e salve. O saldo e o lançamento aparecem no painel.
3. Em **Guia DAS**, toque em **Marcar como pago**. O status muda para **Paga**; o app só registra uma declaração, não executa pagamentos.
4. Em **Resumo**, mostre o gráfico e a projeção. Para o pitch: anotar uma venda agora atualiza o caixa e ajuda a perceber cedo quando o faturamento se aproxima do limite.

No painel, edite a **Meta mensal de faturamento** e acompanhe quanto falta para alcançá-la. A meta fica neste dispositivo, separada por perfil. Os alertas aparecem a partir de **70%** e **90%** do teto. Em **Movimentações recentes**, filtre por categoria ou toque em um lançamento para abrir e compartilhar o **Recibo** (no navegador, quando necessário, ele é copiado como texto). O recibo não é um documento fiscal.

O cartão do DAS mostra a última competência encerrada, com o prazo estimado no dia 20 do mês seguinte, ajustado para o próximo dia útil quando cai no fim de semana. Consulte a guia oficial para confirmar a data, inclusive quando houver feriados.

## Página de apresentação

O site é responsivo e não precisa de build. Abra `landing/index.html` para usar a demo local, as calculadoras, o FAQ e as respostas por regras. Para usar o assistente com IA, rode o servidor Node (sem dependências adicionais):

```sh
test -e .env || cp .env.example .env
node --env-file-if-exists=.env server/index.mjs
```

Abra **http://127.0.0.1:8091**. O servidor escuta apenas nesta máquina por padrão. Se a porta estiver ocupada, altere `SITE_PORT` no `.env` e abra a URL indicada ao iniciar o servidor. O Node serve a página e `/api/assistente` no mesmo endereço; não é necessário configurar um segundo servidor para o proxy.

Em **Testar a demo**, preencha o cadastro rápido com dados de exemplo. Ele não cria uma conta remota nem envia e-mail; o perfil, a meta e os lançamentos ficam só no navegador. **Sair da demo** mantém o perfil; **Apagar dados desta demo** remove os dados deste navegador.

Para habilitar a IA online, configure `API_KEY` e `AI_PROVIDER` no `.env` local ou no ambiente do servidor. Provedores: `openai`, `anthropic`, `google`, `groq`, `openrouter`, `mistral`, `nvidia` ou `compatible`. `AI_MODEL` permite alterar o modelo padrão. Para uma API compatível com OpenAI sem provedor predefinido, preencha também `AI_BASE_URL` com a URL base HTTPS e `AI_MODEL`. Reinicie o servidor após mudar a configuração.

Para NVIDIA NIM, use `AI_PROVIDER=nvidia` e uma chave da NVIDIA com acesso à inferência hospedada. O servidor usa `https://integrate.api.nvidia.com/v1` com o modelo padrão `nvidia/nemotron-3.5-bolt-e4b`. Deixe `AI_BASE_URL` e `AI_MODEL` em branco para usar esses padrões.

A chave de IA nunca vai para o navegador. Quando você pergunta ao assistente ou clica em **Analisar meu caixa**, o servidor encaminha a pergunta e, se houver um painel ativo, apenas atividade, UF e totais. Nome, negócio, e-mail, cidade e descrições de lançamentos não são enviados automaticamente. Não digite dados pessoais ou bancários no chat. Sem configuração, ou se o provedor falhar, o assistente mostra **Modo local** e responde com as regras do app. As respostas são informações gerais, não orientação contábil.

### GitHub Pages

Em **Settings → Pages**, mantenha **GitHub Actions** como fonte. A cada push em `main`, o workflow **Publish landing page** publica a pasta `landing/` no ambiente `github-pages`, sem depender da branch `gh-pages`. Com o workflow na `main`, você também pode executá-lo em **Actions → Publish landing page → Run workflow**.

Após a primeira publicação bem-sucedida, o site estará em **https://joaovictoreth1.github.io/mei-em-dia/**. O GitHub Pages serve apenas os arquivos estáticos; o assistente desse endereço responde em **Modo local**, sem enviar a pergunta para um servidor.

Para verificar também as funções da página e o proxy:

```sh
node --test tests/site.test.mjs
```

## Conta real opcional (Supabase)

1. Crie um projeto no Supabase e, em **SQL Editor**, execute `supabase/schema.sql` uma vez.
2. Habilite login com e-mail e senha e crie um usuário em **Authentication → Users**. A interface não inclui cadastro nem recuperação de senha.
3. Se ainda não tiver um `.env`, crie-o a partir de `.env.example`. Preencha `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com a URL do projeto e sua chave pública, sem substituir as configurações do site. Não use a chave de serviço. Reinicie o Expo.
4. Toque em **Já tenho uma conta** e entre com o usuário criado. A conta começa sem lançamentos e o banco restringe cada registro ao titular (RLS). Os dados simulados nunca são enviados ao banco.

O limite anual geral usado no MVP é R$ 81.000 e pode ser proporcional no ano de abertura. O valor do DAS na demo é fictício; consulte a guia oficial para pagar e confirmar o valor e o vencimento. A projeção é ilustrativa e não substitui orientação contábil.

### Limite de vencimento estimado

O painel estima a data do DAS usando o dia 20 do mês seguinte à competência e
move sábados e domingos para segunda-feira. Não consulta feriados nem datas
oficiais; confirme o vencimento na guia antes de pagar.

## Estrutura e verificações

- `app/`: quatro rotas e composição dos provedores.
- `src/components/`: navegação, componentes reutilizáveis e estados de carregamento, vazio e erro.
- `src/services/`: Supabase Auth, persistência remota e cache TanStack Query; demo com dados locais e latência simulada.
- `src/store/`: sessão demo e lançamentos persistidos via Zustand + AsyncStorage.
- `src/utils/`: máscara/formatadores BRL, cálculos e dados seed.

```sh
npm run typecheck
npm test
```

O workflow **Verify app and landing** executa esses checks com Node.js 24 em
pull requests e pushes para `main` ou `devin/**`. Ele não publica o site nem
precisa de credenciais do Supabase ou de provedores de IA.
