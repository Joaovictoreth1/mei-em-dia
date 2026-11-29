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

## Conta real opcional (Supabase)

1. Crie um projeto no Supabase e, em **SQL Editor**, execute `supabase/schema.sql` uma vez.
2. Habilite login com e-mail e senha e crie um usuário em **Authentication → Users**. A interface não inclui cadastro nem recuperação de senha.
3. Copie `.env.example` para `.env` e preencha `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com a URL do projeto e sua chave pública. Não use a chave de serviço. Reinicie o Expo.
4. Toque em **Já tenho uma conta** e entre com o usuário criado. A conta começa sem lançamentos e o banco restringe cada registro ao titular (RLS). Os dados simulados nunca são enviados ao banco.

O limite anual geral usado no MVP é R$ 81.000 e pode ser proporcional no ano de abertura. O valor do DAS na demo é fictício; consulte a guia oficial para pagar e confirmar o valor e o vencimento. A projeção é ilustrativa e não substitui orientação contábil.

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
