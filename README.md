# Painel ImagineUP

Painel administrativo do app ImagineUP, da Imagine Music. Só a equipe entra: estar logado no Firebase não basta, a conta precisa ter um documento `staff/{uid}` ativo.

Stack: Next.js 16 (App Router), React 19.2, TypeScript estrito, Tailwind CSS 4 e o SDK JavaScript do Firebase 12. O painel usa o projeto Firebase `imagine-up-app`, o mesmo do app de fãs.

Regras do Firestore e Cloud Functions ficam no repositório do app (`ImagineMusic2026/imagineup-app`) e são publicadas só de lá. Este painel apenas lê e chama o que o contrato da equipe define. O site público do ImagineUP é outro repositório (`ImagineMusic2026/imagineup-LP`).

## Como rodar

Com o Node 24 (a versão do `.nvmrc`, a mesma do CI, da Vercel e das Cloud Functions do app):

```bash
npm install
cp .env.example .env.local   # e preencha os valores
npm run dev
```

O painel abre em http://localhost:3000. Sem as variáveis do Firebase, as telas mostram "Firebase não configurado" em vez de quebrar.

No Claude Code, a configuração `imagineup-admin` do `.claude/launch.json` (local, fora do git) faz o mesmo.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento na porta 3000 |
| `npm run build` | Build de produção (não roda o lint) |
| `npm start` | Serve o build |
| `npm run lint` | ESLint (`eslint .`) |
| `npm run typecheck` | TypeScript sem gerar arquivos (`tsc --noEmit`) |
| `npm test` | Testes das regras puras (equipe, artistas, recorte da foto, erros, formatos, dias, números do dia, régua, lotes), da sessão e das leituras (`node --test`, com dublês no lugar do Firebase) |

Antes de publicar, rode os quatro: `lint`, `typecheck`, `test` e `build`.

### ESLint 10 (plano)

O painel está no ESLint 9.39, que o npm já marca como sem suporte, com o `eslint-config-next` 16.4.6, a versão do `next`. A troca para o ESLint 10 vai junto com o `eslint-config-next`, sempre na mesma versão do `next`.

- **O que trava.** Três plugins que o `eslint-config-next` traz ainda não declaram o ESLint 10 (consulta de 10/12/2026): `eslint-plugin-react` 7.37.5, `eslint-plugin-import` 2.32.0 e `eslint-plugin-jsx-a11y` 6.10.2, todos com teto no 9. Os outros (`eslint-plugin-react-hooks` 7.1, `typescript-eslint` 8.75 e `eslint-import-resolver-typescript`) já aceitam o 10. Nem o `eslint-config-next` 16.5.1 nem o canário 16.6 trocam esses três.
- **O ensaio.** Numa cópia do repositório, o ESLint 10.16.0 com o `eslint.config.mjs` de hoje passou o repositório inteiro, e as regras continuam disparando (a `no-restricted-imports` do `getDocs`, a `@next/next/no-img-element` e a `jsx-a11y/alt-text`). O `npm install` e o `npm ci` passam com avisos de peer (`ERESOLVE overriding peer dependency`), sem `--force` nem `overrides`.
- **Quando.** Junto com a subida do Next para a 16.5 ou depois, assim que os três plugins declararem o 10: o `eslint` vai para o 10 e o `eslint-config-next` para a versão do `next`, e o `npm ci` do CI e da Vercel fica sem avisos. Quem aceitar os avisos de peer antes disso já pode trocar hoje.
- **Como.** Conferir os tetos com `npm view eslint-plugin-react peerDependencies` (e o mesmo para `eslint-plugin-import` e `eslint-plugin-jsx-a11y`), rodar `npm i -D eslint@10 eslint-config-next@<versão do next>` e depois os quatro scripts acima. O PR leva o `package-lock.json`, e o `eslint.config.mjs` continua sem `FlatCompat`.

## Variáveis de ambiente

Ficam em `.env.local` (fora do git). O `.env.example` tem só os nomes.

| Nome | Para quê |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Configuração do app web do `imagine-up-app` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Idem |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Idem |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Idem |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Idem |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Idem |
| `NEXT_PUBLIC_FIREBASE_EMULATOR_HOST` | Opcional. Liga os emuladores (veja abaixo) |
| `NEXT_PUBLIC_FIREBASE_EMULATOR_AUTH_PORT`, `_FIRESTORE_PORT`, `_FUNCTIONS_PORT`, `_STORAGE_PORT` | Opcionais. Portas dos emuladores (padrões 9099, 8080, 5001 e 9199) |

As variáveis `NEXT_PUBLIC_*` entram no código no momento do build. Na Vercel, cadastre antes de publicar e publique de novo depois de mudar.

## Emuladores

Para testar sem tocar no projeto real, suba os emuladores no repositório do app (`imagineup-app`, projeto `demo-imagine-up-app`) e ponha no `.env.local`:

```bash
NEXT_PUBLIC_FIREBASE_EMULATOR_HOST=127.0.0.1
```

Com isso o painel usa o projeto `demo-imagine-up-app` (bucket `demo-imagine-up-app.appspot.com`) e se liga ao Auth (9099), ao Firestore (8080), às Functions (5001) e ao Storage (9199) do emulador, ignorando as chaves reais. As outras variáveis podem ficar vazias. Reinicie o `npm run dev` depois de mudar o arquivo.

Se outra sessão já ocupa as portas padrão, suba os emuladores com uma cópia do `firebase.json` em outras portas e aponte o painel para elas com `NEXT_PUBLIC_FIREBASE_EMULATOR_AUTH_PORT`, `_FIRESTORE_PORT`, `_FUNCTIONS_PORT` e `_STORAGE_PORT`.

## Estrutura

```
imagineup-admin/
  public/imagine-logo.png      logo da Imagine (branco)
  src/app/
    layout.tsx                 fontes (Sora e Manrope, servidas pelo painel), título e noindex
    entrar/                    login e "Esqueci minha senha"
    convite/[inviteId]/        aceite do convite (token no # do link)
    (painel)/                  tudo que fica atrás do login
      layout.tsx               AuthProvider, StaffProvider, guard e casca
      page.tsx                 Visão geral (/)
      crescimento/ ranking/ fas/ artistas/ fa-clubes/ missoes/ recompensas/ moderacao/ suporte/ logs/
      equipe/                  equipe e convites (só admin)
  src/components/
    ui/                        botão, campos (texto, lista, interruptor), avisos, diálogo,
                               confirmação, menu, copiar link, lista em tempo real,
                               pedido de diálogo que fecha quando a permissão cai
                               (use-edit-request);
                               do bloco 11: leitura única (use-load, use-paged-list),
                               cartões de número, gráficos de barras, período, tabela
                               com "Carregar mais", busca, filtros, selo de situação,
                               abas, estado vazio, detalhes, campo de imagem, lote,
                               "Atualizar", Subir e Descer (order-buttons)
    painel/                    lateral, guard, cabeçalho, cartão de seção, estados das seções,
                               porta da seção (section-gate), avatar do fã, data dos números
    auth/                      telas de login e de convite
    equipe/                    listas, convite e troca de nível
    artistas/                  /artistas (centrais), /artistas/mural e /artistas/agenda, a navegação
                               entre as três, os diálogos de central, post, comentários e show
    visao-geral/ crescimento/  Visão geral; Crescimento com cadastros, ativos e o Comparativo
    ranking/                   temporada atual e próxima, ranking ao vivo, temporadas passadas
    fas/                       lista e busca, a ficha com as abas e o ajuste de pontos
    missoes/                   missões e meta, conquistas, régua de pontos
    fa-clubes/                 candidaturas, fã-clubes, publicações para revisar, publicadas sem
                               revisão, denúncias e comentários; as duas fichas (a do fã-clube com
                               os números e a taxa, os seguidores, o selo de oficial, a publicação
                               sem revisão, o Destaque, as recompensas, as publicações com os
                               comentários e o registro do ocultar do gestor);
                               os diálogos das decisões e do Recompensar; e o cartão "Aguardando a
                               equipe" da Visão geral
    recompensas/               pedidos (com os contatos), catálogo e números
    moderacao/                 fila, resolvidos, ocultos, suspensos e a página do fã
    suporte/                   as mensagens dos fãs (Abertas e Resolvidas), com o filtro de tipo
    logs/                      auditoria com os filtros e os detalhes
  src/lib/
    firebase.ts                inicialização preguiçosa e emuladores
    auth-context.tsx           sessão do Firebase Auth
    staff-context.tsx          staff/{uid} em tempo real (onSnapshot)
    staff.ts                   tipos, seções, papéis e regras de permissão (puro)
    staff-data.ts              leituras em tempo real da equipe e dos convites
    staff-api.ts               chamadas às Cloud Functions (southamerica-east1)
    artists.ts                 tipos, gêneros, @, contato, formulário, publicação e ordem (puro)
    artist-photo.ts            recorte 3:4 e as duas versões da foto no navegador
    artist-storage.ts          envio das fotos para o Storage
    artist-data.ts             centrais e privados em tempo real, juntos pelo id
    artist-api.ts              chamadas às Cloud Functions dos artistas
    session.ts                 login, nova senha e saída
    errors.ts                  mensagens de erro em português (puro)
    validation.ts              validação dos formulários (puro)
    invite.ts                  regras da página do convite (puro)
    callable.ts                o `call` das Cloud Functions, com o prazo longo de 130 s
    format.ts                  números, pontos, porcentagens, variação, datas e horas (puro)
    day.ts                     dias, semanas e meses de São Paulo, espelho do servidor (puro)
    stats.ts                   os números do dia: soma, fechamento, séries, ativos e retenção (puro)
    stats-data.ts              dias fechados (statsDaily), statsMeta/close e os shards de hoje
    firestore-page.ts          páginas por cursor e count()
    fan-profile.ts             perfil do fã (puro) e fan-profile-data.ts, as leituras dele
    levels.ts                  régua de níveis, espelho do servidor (puro)
    game-names-data.ts         títulos das missões e nomes das conquistas
    artist-names-data.ts       nomes das centrais em leitura única
    moderation-api.ts          callables da Moderação (o moderateComment também serve o Mural)
    image-prep.ts              imagem recortada e reduzida no navegador (puro nas contas)
    media-storage.ts           envio de imagens e do vídeo para o Storage
    batch.ts                   ações em lote, uma chamada por vez (puro)
    overview.ts growth.ts compare.ts   contas da Visão geral e de Crescimento (puras)
    audit.ts audit-data.ts     rótulos, alvos e filtros dos Logs; as consultas de staffAudit
    fans.ts fan-data.ts fan-search.ts fan-api.ts   a seção Fãs: contas, leituras, busca e callables
    season.ts season-data.ts season-api.ts         Ranking e temporadas
    missions.ts achievements.ts points-config.ts   missões, conquistas e régua (puros)
    game-data.ts game-api.ts   leituras e callables de Missões e régua
    fan-clubs.ts fan-club-data.ts fan-club-api.ts  Fã-clubes: candidaturas, fã-clubes, publicações, denúncias,
                               comentários, números e a taxa, seguidores, o Recompensar e a
                               decideFanClub; fan-club-media.ts,
                               as fotos da publicação oculta lidas pelo caminho
    rewards.ts reward-data.ts reward-api.ts        Recompensas e resgates
    moderation.ts moderation-data.ts               a Moderação (puro e leituras)
    support.ts support-data.ts support-api.ts      o Suporte: tipos, aparelho, consultas, perfis e a callable
    posts.ts post-data.ts post-api.ts post-media.ts   o Mural (o vídeo e a capa no navegador)
    events.ts event-data.ts event-api.ts           a Agenda (fusos e UFs copiados do servidor)
  tests/                       testes com node:test; fakes/firestore.mjs é o dublê das leituras
```

Componentes nunca importam o Firebase: tudo passa por `src/lib`.

## Como o acesso funciona

- **Login.** Entrar só abre a sessão. O guard do painel lê `staff/{uid}` em tempo real: com status `active`, a pessoa entra; sem documento, a conta sai e volta para o login com "Esta conta não tem acesso ao painel."; com `disabled`, sai com "Seu acesso ao painel foi desativado. Fale com um admin."; numa sessão de antes do `authValidAfter` (o `auth_time` do token, lido com `getIdTokenResult`, menor que o do login que ligou a conta ou de um corte), sai com "Esta sessão é de antes da última mudança no seu acesso. Entre de novo para usar o painel.". O motivo vai no endereço (`/entrar?motivo=`).
- **Níveis.** Admin vê tudo e gerencia a Equipe. Editor vê e altera as seções liberadas. Leitor só vê as seções liberadas. A lateral mostra só o que a pessoa pode ver, e a mudança feita por um admin aparece na hora.
- **Convites.** O admin escolhe nome sugerido, e-mail, nível e seções em Equipe. O servidor grava o convite, manda o e-mail e devolve o link, que vale 7 dias e uma vez só (reenviar gera outro link e invalida o anterior). O token vai depois do `#`, que o navegador nunca manda para servidor nenhum.
- **Aceite.** Se o e-mail ainda não tem conta, a pessoa escolhe nome e senha (8 ou mais caracteres). Se já tem conta no app ImagineUP, entra com a senha dessa conta e o painel é ligado à mesma conta; o perfil de fã continua existindo. A sessão aberta pelo convite fica só na aba, como no login sem "Lembrar de mim".
- **Segurança.** O que a tela esconde é conforto. Quem protege os dados são as regras do Firestore e as Cloud Functions, que leem `staff/{uid}` a cada pedido.

## Telas do bloco 11: leitura e números

O contrato das telas novas é a seção 26 de `imagineup-app/docs/arquitetura-api.md`. As convenções que valem para todas:

- **Sem escuta em tempo real.** Nenhuma tela nova usa `onSnapshot` (decisão do dono, para não gastar leitura): tudo lê ao abrir e no botão "Atualizar", com a hora da última leitura. O `useLoad` faz a leitura única (a função de leitura vem do `useCallback`), e o `usePagedList` faz as listas com "Carregar mais" por cursor (25 por vez, 50 nos Logs) e o total por `count()`. As escutas de antes ficam: o acesso de quem está logado, Equipe e a lista de centrais.
- **Leitura do servidor.** As consultas de leitura única passam pelo `readQuery` (`src/lib/firestore-read.ts`, o `getDocsFromServer`): sem rede, a leitura falha com "Sem conexão" em vez de voltar vazia do cache, e o `useLoad` lê de novo quando a conexão volta. As leituras de documento dessas telas passam pelo `readDoc` (o `getDocFromServer`) pelo mesmo motivo: o `getDoc` só falha sozinho com o documento que nunca foi lido na sessão, e o que já foi lido volta do cache em memória, com a tela mostrando "Atualizado às" sobre dado velho. Ficam no `getDoc` o `getArtist` e o `getArtistPrivate`, que a escuta das centrais mantém em dia. O lint barra no `src` o `getDocs`, o `getDocsFromCache` e o `getDocFromCache`, que sem rede respondem com o cache (vazio ou velho); só o `firestore-read.ts` fica de fora.
- **Porta da seção.** Toda página nova usa o `SectionGate`. Ações só com `canEditSection`; o Leitor vê tudo, sem botões.
- **Números do dia.** O servidor fecha cada dia às 00:20 (`closeStatsDays`) num documento `statsDaily/{dia}`. As telas leem os dias fechados por faixa (até 90 por consulta) e o `statsMeta/close`, e o `DataFreshness` diz até quando os números vão. Só o dia de ontem, antes do fechamento dele, é somado no navegador; hoje, só pelo botão "Ver hoje até agora". Os períodos são de 7, 30 ou 90 dias terminando ontem. O retrato da noite (fãs, membros por central) vale o do último dia que tem um, e os ativos da semana e do mês somam `newInWeek` e `newInMonth`, nunca `actives.day`.
- **Cores.** Lima só para pontos (o tom `points` do `MetricCard` e dos gráficos); ciano para estados bons e destaques; rosa só em botões e foco. Selos de situação pelo `StatusChip`, nunca em lima.
- **Ações.** O erro aparece dentro do diálogo com a frase do servidor; a falha sem motivo (`mayHaveRunOnServer`) diz "Não deu para confirmar se a mudança foi gravada" (`actionErrorMessage`) e a tela lê de novo.
- **Configuração versionada.** Régua, missões, conquistas e temporada levam o `version` lido como `expectedVersion`. O `config-changed` mostra "A configuração mudou enquanto você editava. Recarregue os dados, confira e salve de novo." com "Recarregar dados", que lê o documento de novo e refaz o formulário. Ações em sequência (ordem, "Arquivar encerradas") encadeiam a versão de cada resposta.
- **Ids do painel.** `createReward`, `createPost` e `createEvent` recebem o id gerado no navegador (`doc(collection(...)).id`): a nova tentativa depois de uma resposta perdida não cria outro rascunho. A criação em passos (criar, enviar a mídia, gravar, publicar) retoma do passo que falhou. O `createMission` sem resposta é conferido em `config/missions/versions/{n}`.
- **Lotes.** "Arquivar encerradas", "Recusar pedidos abertos" e "Ocultar todos os comentários" rodam uma chamada por vez, com o progresso, o botão de parar e o resumo (`batch.ts`, `BatchProgress`).
- **Dados de fã.** Os contatos de um pedido (`getRedemptionContacts`: o nome, o @, o e-mail e, desde a seção 35 da nota do app, o WhatsApp) vivem só no diálogo: fechou, saem da memória, e nada vai para o armazenamento do navegador. O WhatsApp é conferido de novo (`src/lib/whatsapp.ts`) antes de virar o link `https://wa.me/<dígitos>`, com a mensagem do pedido; abrir o link deixa o endereço no histórico do navegador, como qualquer link. Na ficha da candidatura a fã-clube, as redes, o texto de divulgação e o WhatsApp (do contato do fã) aparecem só para quem edita a seção, como as regras deixam, e também só vivem na tela. Quem denunciou um comentário nunca aparece.

### O que cada tela faz

- **Visão geral** (`/`): os cartões do período (7, 30 ou 90 dias) contra o período anterior, os gráficos por dia e as listas do topo.
- **Crescimento** (`/crescimento`): cadastros e origem, ativos e retenção, e o Comparativo de centrais, campanhas e períodos.
- **Ranking e temporadas** (`/ranking`): a temporada atual e a próxima, o ranking ao vivo (`getPanelRanking`), as passadas com o pódio, encerrar e rodar a virada.
- **Fãs** (`/fas` e `/fas/[uid]`): lista, busca por nome, @, código, uid e e-mail; a ficha com extrato, centrais, curtidas, presenças, comentários, convites e resgates; o ajuste de pontos.
- **Missões e régua** (`/missoes`): missões com a meta da temporada, filtros, alvo pela central, publicar, encerrar, arquivar e trazer de volta; conquistas; a régua em quatro blocos com "Salvar" próprio (os valores, o check-in diário, os tetos e os níveis). Detalhes do check-in em "Check-in diário", abaixo.
- **Recompensas e resgates** (`/recompensas`): pedidos por situação com a busca pelo código e os contatos (com o WhatsApp e o link da conversa; nos pedidos de prêmio de fã-clube, também o Instagram); o catálogo com foto, estoque e ordem, e embaixo as recompensas "Só para prêmios de fã-clube"; os números do período, com a coluna Prêmios.
- **Moderação** (`/moderacao` e `/moderacao/fas/[uid]`): a fila, os resolvidos, os ocultos e os suspensos; na página do fã, suspender, ocultar em lote, trocar o @ e tirar a foto.
- **Fã-clubes** (`/fa-clubes`, `/fa-clubes/candidaturas/[uid]` e `/fa-clubes/[id]`): as candidaturas, com Aprovar e Recusar na ficha; os fã-clubes com as colunas dos números e o selo de oficial ao lado do nome, com Pausar, Reativar, Destacar e Recompensar na ficha e, só para admin, Encerrar, Oficializar, Tirar a oficialização, Publicar sem revisão e Tirar a publicação sem revisão; as publicações para revisar; as publicadas sem revisão; as denúncias; e os comentários. O `?aba=` do endereço abre uma aba (`publicacoes`, `sem-revisao`, `denuncias`, `comentarios`). Detalhes em "Fã-clubes", abaixo.
- **Suporte** (`/suporte`): o que os fãs mandam pelos Ajustes do app (problema, sugestão e feedback), nas abas Abertas e Resolvidas, com o filtro de tipo; Marcar como resolvida e Reabrir. Detalhes em "Suporte", abaixo.
- **Logs e auditoria** (`/logs`): as entradas com os filtros por período, seção, pessoa, ação e alvo, e os detalhes de cada uma. O `?alvo=` do endereço (`/logs?alvo=fanClub:<id>`, o "Abrir nos Logs" de uma ficha) abre já filtrado pelo alvo, no período inteiro.
- **Artistas** (`/artistas`, `/artistas/mural`, `/artistas/agenda`): as centrais; o mural com a mídia e os comentários; a agenda com o fuso de cada show.

## Artistas e centrais

Artista e central são a mesma coisa: o @ é o id de `artists/{id}` e vira o link da central no app. Não existe conta de artista: o selo verificado é só uma marca. O contrato completo mora no `imagineup-app`.

Cada central tem dois documentos com o mesmo id. `artists/{id}` é o que o app mostra (nome, @, gênero, cidade, bio, selo, fotos, ordem, status, fãs e datas), e os fãs logados leem o documento inteiro. `artistPrivate/{id}` guarda o que só a equipe vê: gestor, autorização de uso de imagem, e-mail e celular de contato, e quem criou e editou. O painel escuta os dois em tempo real e junta pelo id.

- **Quem mexe.** Admin e Editor com a seção Artistas criam, editam, publicam, tiram do ar e reordenam. Leitor só vê: o botão "Ver" abre os dois documentos da central só para leitura, gestor, autorização e contato incluídos. Apagar é só de admin.
- **Tela.** Contagem no cabeçalho, cartões "Centrais no ar" e "Aguardando publicação", a lista de rascunhos (com o que falta para publicar) e todas as centrais na ordem de destaque, em tempo real (`onSnapshot` de `artists` e de `artistPrivate`, juntos pelo id e ordenados no painel). A lista aparece assim que as centrais chegam; enquanto o privado de uma central não chega, a coluna "Gestor" mostra "Carregando..." e a autorização conta como não recebida. Se uma das duas escutas falhar, as duas param e a tela mostra o erro com "Tentar de novo". Os 4 primeiros no ar são os destaques da escolha de artistas no app.
- **Ordem.** Subir e Descer mudam a lista na hora, anunciam a nova posição para leitor de tela e, 0,6 s depois do último clique, mandam a lista inteira para `reorderArtists`. Os envios vão um de cada vez e só o mais novo espera (`latest-sender.ts`), então um pedido antigo atrasado nunca chega depois do novo; sair da página durante a espera manda a ordem na hora. Se o servidor recusar, a ordem volta.
- **Criar.** O @ segue a regra do servidor: `^[a-z0-9_]{3,30}$`, fora do formato `__.*__` (ids que o Firestore reserva) e fora dos reservados. Ele é sugerido pelo nome (sem acento, só a-z e 0-9) até ser editado à mão; sugerido ou digitado, passa pela mesma regra no painel e só então é conferido com `checkArtistHandle` 400 ms depois de parar de digitar. Os @ dos fãs e das centrais são um espaço só (`usernames/`). Salvar faz, em ordem: `createArtist` (rascunho, sem foto), envio das duas imagens para `artists/{id}/`, `updateArtist` com os caminhos e, se pedido, `setArtistStatus`. Se um passo falha, a central fica como rascunho, a mensagem diz o que faltou e a nova tentativa continua dali. Se a resposta do `createArtist` se perde (rede, servidor demorando), o @ fica travado e a nova tentativa que voltar com "@ em uso" lê `artists/{@}` e `artistPrivate/{@}`: rascunho criado pela mesma pessoa (`createdBy` do privado) é retomado, em vez de pedir outro @ e deixar uma central perdida.
- **Foto.** O navegador abre a foto (`createImageBitmap`, já girada pelo EXIF), recorta o centro em 3:4 e gera 1200x1600 e 480x640 em WebP (JPEG se o navegador não souber WebP). HEIC é recusado com mensagem; abaixo de 600x800 aparece o aviso de foto pequena. Cada envio tem nome novo, cache de um ano e largura e altura no metadado; ao gravar a foto nova (ou tirar a foto), o servidor apaga os outros arquivos da pasta. As imagens aparecem com `next/image` `unoptimized`, sem a otimização da Vercel.
- **Publicar.** Precisa de foto e da autorização de uso de imagem marcada (lida do privado). Sem o privado carregado, publicar nunca é liberado. Tirar do ar não apaga nada. Clicar em "Publicar" com algo faltando mostra o motivo na linha.
- **Apagar.** Só admin vê a lixeira, em todas as linhas de "Rascunhos" e de "Todas as centrais", e ela vale para central em qualquer status. A confirmação é vermelha, e a de central no ar avisa que ela sai do app na hora. O servidor apaga os dois documentos, a reserva do @ e todos os arquivos de `artists/{id}/`. Central com fãs (`fanCount > 0`) não é apagada: a lixeira fica com `aria-disabled` e o clique mostra na linha "Essa central tem fãs. Tire do ar em vez de apagar.", a mesma regra do servidor (`has-fans`). Depois de apagar, o aviso vai para o topo da lista e o foco para o título dela.
- **Avisos.** O resultado de cada ação aparece onde ela aconteceu: na linha da central, no topo da lista (quando a linha saiu dela) ou no topo da página (criar). O leitor de tela ouve pelas regiões vivas do topo da página.
- **Edição.** Só o que mudou vai para o `updateArtist`, que grava cada campo no documento certo. Gestor, autorização e contato vêm do privado que a lista já trouxe; se ele ainda não chegou, é lido uma vez ao abrir, e até lá esses campos ficam travados. Se a leitura falhar, salvar não mexe neles e "Salvar e publicar" não publica. O gestor vem da equipe ativa para admin; para editor, as regras não deixam listar `staff`, então aparecem só a própria pessoa e o gestor atual.

## Fã-clubes

O fã-clube gerido pelo fã é a seção 34 de `imagineup-app/docs/arquitetura-api.md`: o fã pede o fã-clube de um artista nos Ajustes do app, a equipe aprova, o gestor publica com a revisão da equipe, os fãs seguem, e a equipe reconhece os melhores com o Destaque, com pontos e com prêmios de verdade, que viram pedidos da loja. O painel é o Painel A (as candidaturas e as decisões do fã-clube) e o Painel B (o resto da 34.10), contra o servidor das etapas 1 a 5 (34.14 e 34.22), o do selo de oficial (34.23) e o da publicação sem revisão (34.25). A Fase 2 (seção 37: comentários, reações e menções, os itens de 37.10) entra contra o servidor das etapas 1 a 4 de 37.13. Onde o código do servidor e o desenho divergem, vale o código.

- **Quem mexe.** A seção `fanClubs` (Fã-clubes, grupo Comunidade). O editor com a seção aprova, recusa, pausa, reativa, destaca, decide as publicações e as denúncias, confere as publicadas sem revisão e recompensa; só o admin encerra, oficializa, tira a oficialização e liga e tira a publicação sem revisão (o editor recebe `admin-only`); o Leitor vê tudo sem botões. Ninguém decide a própria candidatura, o próprio fã-clube nem a própria publicação (`self`); no comentário, nem o autor nem o gestor do fã-clube decidem (o gestor é parte do ocultar). Tudo passa pela callable `decideFanClub` (`src/lib/fan-club-api.ts`), uma só, com a auditoria na mesma transação. No Recompensar, cada parte pede a seção dela (decisão 7): o Destaque, só Fã-clubes; os pontos, também Fãs com edição; o prêmio, também Recompensas com edição.
- **O estado que a tela mostrou.** Cada decisão manda o `expected` (a rodada e o `submittedAt` da candidatura, em ms; o status do fã-clube; o status da publicação; a rodada da denúncia; o status do comentário, com a `round` do item da fila). Diferente do de agora, o servidor recusa com `stale-decision`: o diálogo mostra a frase, tira o botão de confirmar e a tela lê de novo ao fechar. A mesma decisão já tomada responde `ok` sem gravar, então a falha incerta trava os campos e "Tentar de novo" repete o mesmo pedido.
- **Candidaturas** (a aba padrão). As pendentes da mais antiga para a mais nova, com a contagem por `count()` e o filtro por central (uma, todas, ou "Centrais que eu cuido", pelo `artistPrivate.managerUid`, só com a seção Artistas, até 30 centrais pelo `in`); embaixo, as resolvidas de um status (aprovadas, recusadas ou retiradas), da decisão mais nova. Cada linha traz a foto, o nome e o @ (cópias), a central, o nome proposto, a rodada e há quanto tempo espera.
- **Ficha da candidatura.** A central, o nome proposto, a situação, a rodada, o envio, a decisão, o aceite das regras e a declaração de 18 anos; para quem edita, as redes como links montados pelo painel, o WhatsApp do contato do fã (`users/{uid}/contact/main`, lido só com a candidatura existindo, como a regra pede) com o link `wa.me` e o texto de divulgação até a aprovação; as rodadas pelo `history`; os atalhos para a ficha do fã e a Moderação, para quem tem essas seções. Aprovar confirma ou ajusta o nome (3 a 40; a palavra "oficial" e o filtro ficam com o servidor, que recusa com o motivo embaixo do campo); Recusar pede o motivo da lista.
- **Fã-clubes** (a lista, decisão 36). O nome, com o selo de oficial ao lado quando o fã-clube é oficial (sem coluna nem filtro: filtrar pelo selo pediria um índice que o servidor não tem, 34.23), o gestor, a central, a situação e os números da cópia da noite (`counts`): seguidores, novos em 30 dias, entradas trazidas, cadastros, publicações no ar, o Destaque com o fim e o último reconhecimento, com "atualizado em" pela data da cópia. Antes da primeira cópia (`counts.at` nulo), os números dizem "Sem cópia", em vez de zeros que não são de verdade. Ordena por seguidores, por novos em 30 dias ou pela aprovação, com o status sempre escolhido e a central opcional; "Só os destacados" lista todos os destacados pelo fim do Destaque, sem combinar com os outros filtros (os índices de 34.6).
- **Ficha do fã-clube.** O nome com o selo de oficial, quando tem; o cabeçalho com Pausar, Reativar, Oficializar, Tirar a oficialização e Encerrar (Oficializar só no ativo sem o selo, com o aviso de combinar com o artista antes; Tirar a oficialização em qualquer status, e a pausa mantém o selo, que o encerramento tira; Encerrar pergunta quem pediu: a equipe, e o fã nunca mais se candidata; ou o gestor, que volta depois de 30 dias numa rodada 1 nova); o gestor, a aprovação, as publicações, a oficialização ("Oficial desde {data}, por {nome}", ou "Não oficializado"), o Destaque e o último reconhecimento; a candidatura de origem e o "Abrir nos Logs". Embaixo:
  - **Números:** a soma dos 16 shards de `fanClubStats/{id}/fanClubShards`, que conta na hora (links, visitas, cadastros e entradas trazidas), e a cópia da noite (seguidores, novos em 30 dias e os trazidos que ficaram sobre as entradas trazidas). A seção Fã-clubes não conta os seguidores ao vivo: o `count()` no grupo pede a seção Fãs. A taxa de engajamento de 30 dias (37.11, no molde da `fanClubEngagement` do servidor): as reações e os comentários do mapa `days` dos shards, de hoje e dos 29 dias antes de São Paulo, sobre os seguidores da cópia da noite, com uma casa decimal e a data da cópia ao lado. O gestor vê no app a taxa sobre os seguidores de agora, e os números podem diferir; a taxa é só informação e não decide prêmio.
  - **Neste mês e mês passado:** a cópia menos o `monthStart` do mês corrente, e o `lastMonth`. Os seguidores do mês são o saldo e podem sair negativos.
  - **Qualidade dos seguidores:** as três proporções (contas novas, @ automático e trazidos pelo gestor) sobre os seguidores da cópia, com o aviso de cada uma acima da metade, no molde do `followerQuality` do servidor.
  - **Seguidores recentes:** só com a seção Fãs, pela consulta de grupo `fanClubFollows` (a regra dela pede Fãs), com o nome, o uid, a data, os três sinais e os atalhos para a ficha e a Moderação.
  - **Ocultos pelo gestor:** o `fanClubHideLog` do fã-clube, da linha mais nova, com quantas vezes o gestor ocultou (`count()`): "Ocultou" ou "Reexibiu", a hora, o comentário lido pelo id (ou "Comentário apagado"), o autor e o gestor. A linha mais nova de um comentário ainda oculto pelo gestor oferece o Reexibir; o Ocultar e o Reexibir da equipe vão à auditoria, e a linha do gestor fica.
  - **Destaque e recompensas:** Destacar (o fim, de amanhã a 31 dias, no dia de São Paulo), Tirar destaque e Recompensar, e o registro `fanClubs/{id}/prizes` (a data, quem deu, os pontos, a recompensa, se o cupom já era o prêmio e a nota interna). O registro não guarda o código do pedido nem o cupom (decisão 50): quem tem a seção Recompensas vê o código e o status do pedido, achado pelo `grantId`.
  - **Publicações:** todas, da enviada mais nova, com Ocultar na no ar e Reexibir na oculta; a em análise leva à fila. A que já foi ao ar mostra os totais de reações (cada emoji com o nome por escrito) e de comentários e o "Comentários (N)", com o N dos que aparecem aos fãs (o `commentCount`), que abre os comentários dela em todos os status (o índice `postId, createdAt`), com Ocultar e Reexibir sem a rodada: só o item aberto da fila é resolvido. Quem reagiu nunca aparece, nem para a equipe. A foto e a miniatura aparecem lado a lado: a em análise e a no ar pela URL guardada; a oculta e a tirada do ar pelo caminho, com o `getDownloadURL` do SDK do Storage (o servidor trocou o token, e a regra dá a leitura à seção, 34.22); a recusada e a retirada perderam os arquivos.
- **O Recompensar** (decisões 38 e 43 a 46). O checklist só avisa, sem impedir: ativo há 30 dias, o gestor sem suspensão (com a seção Fãs ou a Moderação) e na central do artista (com Fãs), o regulamento aceito na versão de agora (a `FAN_CLUB_RULES_VERSION` copiada em `src/lib/fan-clubs.ts`, que muda junto com o servidor no passo 11 de 34.15), nenhuma denúncia aceita em 30 dias e pelo menos uma publicação aprovada. As partes: o Destaque, os pontos (só ao saldo, até o teto do papel do Ajuste, somando no orçamento do dia do editor) e o prêmio (as recompensas `prize`, com o estoque, o cupom, a mensagem ao gestor e "O cupom já é o prêmio", que nasce Entregue e não se cancela). A nota interna é obrigatória com pontos ou prêmio. Confirmar manda o `feature` e o `reward` em chamadas separadas, nesta ordem, e diz o resultado de cada um; o `grantId` é sorteado ao abrir o diálogo e vai igual em toda tentativa, e a parte que deu certo não vai de novo. Depois de uma falha incerta do reconhecimento, a tentativa fica guardada na ficha (no molde do Ajuste de pontos): fechar e abrir de novo volta com o mesmo `grantId` e os campos travados, para os pontos e o prêmio não saírem duas vezes. O intervalo do Destaque é conferido pela hora do envio, e não pela da leitura da ficha. As travas do servidor (`prize-not-allowed`) aparecem com a trava que falhou.
- **Publicação sem revisão** (34.25). Na ficha do fã-clube oficial e ativo, o admin liga "Publicar sem revisão" (a confirmação avisa que as publicações do gestor vão ao ar na hora, com a foto, e a equipe confere depois) e, ligada, "Tirar a publicação sem revisão" (o que já foi ao ar fica); o estado aparece como "Publica sem revisão desde {data}, por {nome}". A chave (`directPosts`) só vale com o selo, a pausa mantém, e tirar o selo e encerrar tiram junto; sem o selo, o servidor recusa com `not-official`. Na lista de publicações da ficha, a que foi ao ar sem revisão leva a marca "Sem revisão" até a equipe conferir, e depois "Conferida por {nome}". A aba **Publicadas sem revisão** lista as no ar com o `reviewedAt` nulo, da publicação mais antiga (o índice `status, reviewedAt, publishedAt`), 25 por vez, no card da fila de revisão, com "Conferida" (a decisão `check`, que grava quem conferiu sem mudar o status) e "Ocultar" para quem edita a seção; a publicação sai da lista na hora depois da decisão, e também no `stale-decision` e no `fan-club-post-not-found`. Nos Logs, `fanClub.directPosts.allowed`, `fanClub.directPosts.revoked` e `fanClub.post.checked`.
- **Publicações para revisar.** A fila das em análise, da mais antiga para a mais nova, com a contagem: a foto e a miniatura lado a lado (as duas vão ao ar, e chegam em envios separados), o texto, o fã-clube (com a situação, quando não está ativo), o autor e a central, com a marca "Com foto" ou "Só texto". Quem tem a seção Artistas vê também "Fotos não autorizadas" quando a central desligou as fotos dos fãs depois do envio (a caixa só existe no `artistPrivate`, e o servidor só confere no envio, não na aprovação). Aprovar e Recusar com o motivo da lista, que o gestor vê no app. Os marcados do texto (as `mentions` da Fase 2) aparecem embaixo dele, com o @ e "fã" ou "central", sem repetir; o @ do fã leva à ficha dele só para quem tem a seção Fãs.
- **Denúncias.** A `fanClubReportQueue` aberta, da denúncia mais nova, e a resolvida, da decisão mais nova: a contagem por motivo (com "Uso indevido de imagem" e "Sem motivo"), a rodada, as datas, a publicação com as fotos e o fã-clube. Manter e Ocultar mandam a rodada; Ocultar tira a publicação do ar quando ela ainda está no ar, e Manter nunca reexibe. Na resolvida pela equipe, o card oferece a decisão contrária da mesma rodada (Mantida mostra Ocultar; Ocultada mostra Manter, que só troca a decisão); a encerrada sem decisão da equipe (o gestor tirou do ar, ou as denúncias saíram com a conta de quem denunciou) fica sem botões. A confirmação diz o que vai acontecer pela publicação lida agora, e sem ela lida não promete nada. Quem denunciou nunca aparece.
- **Comentários** (a Fase 2, 37.10). A `fanClubCommentQueue` aberta, da última atividade (a denúncia ou o pedido de revisão), e a resolvida, da decisão mais nova. Cada card lê o comentário pelo id (em lotes de 30 pelo `documentId()`), com o autor das cópias, a marca "Gestor" (o autor é o gestor do fã-clube, calculado na leitura) e "Resposta"; sem o documento, "Comentário apagado". A marca do tipo ("N denúncias" e "Revisão pedida", que podem vir juntas), a contagem por motivo com os rótulos do Mural, a rodada, o status de agora ("Oculto pelo gestor em {data}", "Reexibido pela equipe", "A equipe manteve oculto"), a publicação e o fã-clube. No aberto: Manter e Ocultar no visível; Manter oculto, Reexibir e Ocultar no oculto pelo gestor. No resolvido pela equipe, só o que ainda cabe no status de agora, com a rodada, que troca a resolução dela; sem Manter, que num item resolvido não faz nada. O encerrado sem a equipe (as denúncias saíram, a conta do autor foi excluída, ou o comentário saiu com a publicação ou com o de cima) fica sem botões. A aba Denúncias continua só das publicações. Quem denunciou e quem reagiu nunca aparecem.
- **Visão geral.** O cartão "Aguardando a equipe", só para quem vê a seção, com as candidaturas e as publicações em análise, as publicadas sem revisão, as denúncias abertas, os comentários denunciados e os pedidos de revisão (seis `count()`; o item aberto por denúncia que recebeu o pedido conta como denunciado), cada um com o link para a aba dele: o alarme possível sem notificação, para o prazo de até 24 horas úteis.
- **Moderação.** O "Ocultar também os N comentários visíveis" e o "Ocultar todos os comentários" somam, num segundo `count()`, os comentários do fã nos fã-clubes que o `hideFanComments` também oculta: os visíveis e os ocultos pelo gestor, que o autor ainda vê (a regra deixa a Moderação ler `fanClubComments`).
- **Recompensas.** A recompensa "Só para prêmios de fã-clube" (o status `prize`, custo 0, sem o `order`): a caixa no formulário de criação manda o `prize: true` ao `createReward`, e só ela aceita o tipo Desconto. O catálogo a lista à parte (o `status == 'prize'`), fora da ordem, com Editar, Estoque (a cota de cortesias) e Apagar. Na aba Pedidos, o pedido de prêmio leva o selo "Prêmio", o cupom e a mensagem, e entra no filtro "Recompensa"; o "Ver contatos" mostra o Instagram do gestor no pedido de prêmio, e a mensagem pronta do WhatsApp fala do prêmio. A aba Números ganha a coluna Prêmios.
- **Artistas.** No diálogo da central, "Aceita fã-clubes" e "Fãs podem postar fotos deste artista" (`artistPrivate.fanClubs`), ao lado da autorização de uso de imagem: sem a caixa gravada, ela segue a autorização, e só vale com ela. O `updateArtist` recebe só a caixa mexida que muda o que o diálogo mostrava com a autorização de antes ou com a de depois do envio, no molde do servidor; o `createArtist` não recebe as caixas, então a caixa mexida numa central nova vai no passo do `updateArtist`. A lixeira avisa antes da recusa `has-content` também com o fã-clube ativo ou pausado.
- **Rótulos.** As 21 ações nos Logs (`fanClub.*`, com o `fanClub.officialized` e o `fanClub.unofficialized` do selo, as três da publicação sem revisão e os `fanClub.comment.kept`, `.hidden` e `.restored` da Fase 2, com o status de antes e a rodada), os alvos `fanClub`, `fanClubPost` e `fanClubComment` (o gestor vai como `fan`; a publicação e o comentário levam à ficha do fã-clube), o `fan.comments.hidden` com os comentários do Mural e os de fã-clube contados à parte, o "Fã-clube" nas origens dos convites e nos links, o "Prêmio do fã-clube", a "Reação no fã-clube" e o "Comentário no fã-clube" no extrato, os tetos novos na régua (`fanclub_apply`, `fanclub_post`, `fanclub_upload`, `fanclub_follow`, `fanclub_reaction_set` e `fanclub_comment_sent`), as partes novas do pedido de dados e a frase da suspensão, que pausa o fã-clube do fã e apaga os seguimentos dele, sem devolver nada.
- **Ordem.** O merge do painel vem depois da publicação do servidor do fã-clube (34.15, passos 5 e 7): antes dela, a seção, as coleções e a `decideFanClub` não existem no ar. Uma recompensa `prize` só nasce pelo painel novo: o de antes a leria como rascunho (34.19). A publicação sem revisão entra por último no passo 4 de 34.25, depois do índice, das funções e do EAS Update: antes das funções, o botão receberia `invalid-request` sem gravar, e a aba nova pede o índice.
- **Missões e régua** (a Fase 2, 37.5). As origens `fanclub_like` e `fanclub_comment` nascem em 0, valem só no fã-clube e não contam nas missões. O `config/points` de produção não tem as chaves: o painel mostra o padrão do servidor (0, os limites 50 e 20 pelo `DEFAULT_DAILY_LIMITS` e os tetos 300 e 100), e não "Sem limite", e manda só o que mudou.
- **Ordem da Fase 2.** O merge entra no passo 7 de 37.14, depois das regras, dos índices e das 69 funções no ar: sem eles, as leituras das coleções novas são negadas, a `decideFanClub` não conhece o assunto `comment`, o `updatePointsConfig` recusa as origens e os tetos novos e o `hideFanComments` não oculta os comentários dos fã-clubes que a Moderação passa a contar.

## Suporte

O Suporte dos Ajustes é a seção 38 de `imagineup-app/docs/arquitetura-api.md` (aprovado pelo dono em 03/11/2026): o fã manda "Reportar problema", "Sugerir funcionalidade" ou "Feedback geral" pelo `POST /me/support` da `api`, que grava em `supportMessages/{id}`, e a equipe lê aqui. Onde o código do servidor e esta nota divergem, vale o código.

- **Quem mexe.** A seção `support` (Suporte, grupo Operação, logo depois da Moderação). O admin vê sempre; o editor e o Leitor só com a seção liberada. Admin e editor com a seção marcam como resolvida e reabrem; o Leitor vê tudo, sem os botões (o servidor responde `no-section` à edição dele).
- **A lista.** As abas Abertas (da mais nova, pelo `createdAt`) e Resolvidas (da resolução mais nova, pelo `resolvedAt`), com o filtro de tipo (Todos, Problema, Sugestão, Feedback) como mais um `==` no `kind`: as quatro consultas são os quatro índices compostos da seção 38. Páginas de 20 com "Carregar mais" e o "Atualizar"; o cabeçalho conta as abertas de todos os tipos (um `count()` só com o `==` do status).
- **O card.** O tipo, a data e a hora de São Paulo, o texto inteiro como texto (as quebras de linha mantidas com `white-space: pre-wrap`, nunca como HTML) e, no problema, a linha do aparelho ("Android 14 · app 0.1.0 · update 01a1a459", sem os campos `null`; sem nada, "Aparelho não informado"). Nas resolvidas, quem resolveu e quando. O nome, o @ e a foto de quem mandou não ficam na mensagem: o card lê `users/{uid}` ao vivo, um `get` por fã (a regra dá à seção o `get`, nunca a lista), guardado enquanto a tela está aberta e lido de novo no "Atualizar"; sem o perfil, "Conta não encontrada". O "Abrir a ficha" (`/fas/[uid]`) só aparece para quem vê a seção Fãs.
- **As ações.** "Marcar como resolvida" e "Reabrir" chamam a `resolveSupportMessage` (`{ id, action: 'resolve' | 'reopen' }`) depois da confirmação. Deu certo, a mensagem sai da aba na hora, como na fila da Moderação, e a contagem é lida de novo. A mensagem que já estava no estado pedido responde `ok` sem gravar, então a falha incerta oferece "Tentar de novo" e a lista é lida de novo quando o diálogo fecha. A recusa aparece no diálogo com a frase do servidor; o `message-not-found` ("Essa mensagem não existe mais.", a conta saiu, por exemplo) também tira o card da lista e desliga o botão de confirmar.
- **Logs.** As ações `support.message.resolved` ("Mensagem de suporte resolvida") e `support.message.reopened` ("Mensagem de suporte reaberta"), na seção Suporte do filtro, com o tipo da mensagem por extenso nos detalhes (o texto nunca vai à auditoria). Os alvos são a mensagem (`supportMessage`, "Mensagem de suporte", a principal, com o atalho para `/suporte` para quem vê a seção) e o fã (`fan`, do `fanUid`).
- **Régua e pedido de dados.** O teto do dia `support_message` ("Mensagens de suporte", padrão 5 somando os três tipos) entra no fim dos tetos da régua, e a parte `mensagensDeSuporte` ("mensagens de suporte") no progresso da exportação dos dados do fã.
- **Ordem.** O merge do painel vem depois da publicação do servidor da seção 38 (regras, índices e a `resolveSupportMessage`, a 70ª função): antes dela, a seção `support` não existe no `staff/model.ts`, a leitura de `supportMessages` e do perfil é negada e a callable não existe.

## Check-in diário

O check-in diário com sequência (decisão do dono de 10/11/2026) é do `imagineup-app`: o módulo `functions/src/checkin`, as rotas `GET` e `POST /me/checkin` da `api` e a parte do check-in em `docs/arquitetura-api.md`. O fã toca num card uma vez por dia (o dia de São Paulo), a sequência conta os dias seguidos, e os pontos seguem um ciclo de 7 valores. Tudo nasce atrás de uma chave desligada, `config/points.checkin.enabled`, que em produção só este painel liga. Onde o código do servidor e esta nota divergem, vale o código.

- **Quem mexe.** A seção `missions` (Missões e régua), na aba Régua de pontos. Admin e editor com a seção mudam a chave e os pontos; o Leitor vê o bloco com a chave e os campos travados, sem o "Salvar".
- **O bloco.** "Check-in diário", logo depois dos valores por ação, com o "Salvar check-in" dele: a linha do estado gravado ("Desligado: o app não mostra o check-in e o servidor não paga."), a chave "Check-in ligado" e os pontos do "Dia 1" ao "Dia 7", de 1 a 999 (o 0 não entra: quem desliga é a chave; o teto é do check-in, e não o 10.000 dos valores por ação, porque um valor de quatro dígitos é cortado na trilha do app num celular pequeno). Depois do dia 7 o ciclo volta ao dia 1 e a sequência continua contando; quem pula um dia recomeça do dia 1. Os marcos da sequência não dão pontos: são conquistas.
- **O padrão do servidor.** O `config/points` de produção não tem o bloco até a primeira gravação da régua pelo servidor novo (o "Salvar" de qualquer bloco grava o documento inteiro): o painel mostra o padrão do servidor, copiado à mão no `DEFAULT_CHECKIN` de `src/lib/points-config.ts`, a chave desligada e o ciclo 3, 3, 4, 4, 5, 6 e 15 (o `DEFAULT_CHECKIN_CONFIG` de `functions/src/checkin/model.ts`; mudou lá, muda aqui). O bloco gravado é lido como o servidor lê: a chave só liga com `true`, e o ciclo que não tem 7 inteiros de 0 a 999 vira o padrão inteiro (um valor gravado acima de 999 derruba o ciclo todo, como qualquer outro fora do formato).
- **Salvar.** Os outros blocos mandam só o que mudou; este manda o `checkin: { enabled, cycle }` inteiro ao `updatePointsConfig` sempre que algo nele mudou, com o `expectedVersion` da régua de que o bloco saiu, também na confirmação: o pedido de um bloco que ficou para trás recebe o `config-changed`, em vez de gravar por cima da mudança de outra pessoa, e a confirmação aberta fecha se a régua do bloco mudar por baixo dela ("Dados recarregados. Confira e salve de novo."). Depois de salvar ou do "Recarregar dados", o bloco espera a releitura que pediu: a chave, os campos e o "Descartar" travam, e o botão de salvar mostra "Recarregando..." até ela chegar. Se essa releitura falhar, o bloco destrava com a régua que tinha, a página diz "Não deu para atualizar", e o salvar seguinte pode receber o `config-changed` até o "Recarregar dados" ou uma leitura que dê certo. O check-in não é um valor por ação: não tem linha na tabela, e o painel não manda `values.checkin` nem `dailyLimits.checkin`. A resposta que volta com a versão parada diz que o bloco gravado já era igual ao mandado (o `config/points` mexido à mão no console com a aba aberta): o bloco assume esse estado, a página lê de novo e o aviso é "O check-in diário já estava assim no servidor. A tela foi atualizada.", sem dizer "salvo". O painel só nota uma versão nova: depois de mexer no documento à mão, recarregue as abas abertas.
- **A confirmação.** Salvar uma mudança da chave pede a confirmação antes, nas duas direções. "Ligar o check-in diário?": os fãs passam a ver o check-in no app e a ganhar pontos por ele, em até 1 minuto (o cache da configuração na `api`), e o diálogo repete os pontos do ciclo que vão junto. "Desligar o check-in diário?": o check-in some do app e ninguém pontua por ele; quem ainda não fez o check-in de hoje perde a sequência se ele não voltar antes da meia-noite (horário de Brasília), mesmo desligado por minutos, e com um dia inteiro desligado todas as sequências recomeçam do dia 1 (a chave é a do lançamento, não uma pausa). Mudar só os pontos salva direto. Quando a resposta da confirmação se perde, o diálogo diz "Não deu para confirmar se a mudança foi gravada. Volte e confira a linha do estado do check-in antes de repetir.": a página lê de novo por trás do diálogo, e repetir não grava duas vezes, porque o pedido leva a versão de antes.
- **O servidor de antes.** Sem as funções do check-in no ar, o `updatePointsConfig` recusa a chave `checkin` (`invalid-request` com o campo `checkin`), sem gravar: o bloco diz "O servidor ainda não conhece o check-in diário. Publique as funções antes de salvar." e o formulário fica como estava. O servidor novo aponta o campo de dentro, e o `checkin.cycle.<i>` vira o erro do dia i + 1.
- **Conquistas.** A regra "Sequência de check-in", com o campo "Dias seguidos" (de 2 a 1.000), ao lado das de nível, de primeira vez e de ranking: a conquista sai quando a melhor sequência do fã chega ao número. Com a chave desligada, o servidor deixa as conquistas de sequência fora do que o fã vê e ganha, e o painel continua listando, editando e ordenando. A publicada nesse estado não está no ar: a lista mostra a situação "Em espera" no lugar de "No ar" (como a "Agendada" das missões; com a chave ligada, ela volta a "No ar"), a confirmação do Publicar diz "A conquista fica publicada e entra no app quando o check-in diário for ligado." e o aviso depois dela, "Conquista {nome} publicada. Ela aparece para os fãs quando o check-in diário for ligado."; o diálogo de editar e o de ver avisam "O check-in diário está desligado: a conquista só aparece para os fãs com ele ligado.". As ações continuam pela situação gravada (o "Publicar" não aparece para a publicada). O servidor de antes recusa a regra (`invalid-request` com o campo `achievement.rule`), e o campo "Regra" diz que as funções precisam ser publicadas.
- **Rótulos.** "Check-in diário" nas origens dos pontos (o extrato da ficha do fã e "Pontos por origem" da Visão geral). Nos Logs, a "Régua de pontos alterada" mostra "Campos mudados: check-in diário" e, quando a chave mudou, "Check-in diário ligado" ou "Check-in diário desligado" (o `checkinEnabled` dos detalhes).
- **Para testar.** Só nos emuladores (veja "Emuladores", acima). O painel local com o `.env.local` de verdade e sem o `NEXT_PUBLIC_FIREBASE_EMULATOR_HOST` fala com o projeto de produção: um clique na chave ali é uma mudança em produção. O seed dos emuladores do `imagineup-app` (`npm run emulators:seed`, lá) já liga a chave e publica quatro conquistas de sequência (7, 30, 100 e 365 dias): contra os emuladores o bloco abre em "Ligado", com as quatro "No ar" em Conquistas. Para ver o estado de produção (a chave desligada e a situação "Em espera"), desligue a chave no bloco.
- **Ordem.** O merge do PR do check-in neste painel é o último passo, e só acontece depois de duas coisas: as funções do check-in publicadas no `imagineup-app` e o dono ter fechado a funcionalidade com a cliente. Até lá o PR fica pronto, sem merge. O motivo é que o merge publica na hora: a Vercel publica cada push na `main`, não há painel de homologação, e o bloco aparece, com a chave, para toda a equipe que tem a seção Missões e régua. A sequência inteira: primeiro as funções (sem o bloco gravado, a chave vale desligada), depois a atualização do app, e o painel por último; ninguém liga a chave antes do acordo do dono com a cliente. Antes das funções, o "Salvar check-in" e a regra de sequência só receberiam `invalid-request`, sem gravar. E a primeira conquista de sequência, pelo diálogo ou por um script de carga, só nasce com todas as funções publicadas (elas saem em lotes) e com este painel no ar: uma função ainda no código de antes tira do catálogo, na gravação seguinte, a regra que não conhece, e o painel de antes não lista a conquista nem consegue reordenar as outras (o `reorderAchievements` pede a lista inteira). Depois do merge, quem estava com o painel aberto recarrega a aba: a que abriu antes continua no código de antes até recarregar, sem listar as conquistas de sequência e sem conseguir reordenar. E, com uma conquista de sequência no catálogo, não há volta para o painel de antes nem para as funções de antes, pelos mesmos motivos: a função de antes tira a conquista na gravação seguinte do catálogo (e, ao salvar a régua, regrava o `config/points` sem o bloco do check-in, o que desliga a chave), e o painel de antes a esconde e não reordena mais.

## Publicação (Vercel)

- Projeto próprio na Vercel da cliente, importado deste repositório (público, para os commits de colaboradores publicarem no plano Hobby), com o preset Next.js e sem Root Directory. O site estático é outro projeto, ligado ao `imagineup-LP`.
- Cadastre as variáveis `NEXT_PUBLIC_FIREBASE_*` (sem a do emulador).
- Depois de ter o endereço de produção, ele precisa entrar no `PANEL_ORIGINS` (CORS das funções) e no parâmetro `PANEL_URL` (link do convite) no `imagineup-app`, e as funções precisam ser publicadas de novo.
- O painel sai com `noindex` (metadados, cabeçalho `X-Robots-Tag` e `robots.txt`) e não pode ser aberto dentro de iframe de outro site.
