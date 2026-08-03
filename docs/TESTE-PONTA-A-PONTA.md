# Teste ponta a ponta — Digitalizador

Roteiro manual para validar o sistema completo: backend de salas multi-provider (Fase 1), app com paridade total (Fase 2) e Google Drive via OAuth (Fase 3).

Cobre os dois repositórios:

| Repo | Branch | Papel no teste |
| --- | --- | --- |
| `digitalizador-backend` | `feature/google-drive-oauth` | API, banco, Elasticsearch, OAuth |
| `digitalizador-app` | `feature/app-google-drive-oauth` | App React Native |

---

## 1. Pré-requisitos

| Item | Versão / observação |
| --- | --- |
| Java | 21 |
| Docker + Docker Compose | PostgreSQL (porta **5434**) e Elasticsearch (**9200**) |
| Node | compatível com Expo 54 |
| Dispositivo | Android/iOS físico ou emulador **na mesma rede** do backend |
| Build do app | **Dev client** (`npm run android` / `npm run ios`) |

> **Expo Go não serve.** O fluxo do Google Drive depende do scheme `digitalizador://`, que só existe em build nativo. Rodar no Expo Go faz a etapa OAuth falhar no retorno do browser.

Conta Google usada no teste precisa estar na lista de **test users** do projeto Google Cloud (console → APIs & Services → OAuth consent screen). Fora da lista, o Google bloqueia o consentimento.

---

## 2. Subir o ambiente

### 2.1 Backend

```bash
cd digitalizador-backend
git checkout feature/google-drive-oauth

docker compose up -d          # PostgreSQL + Elasticsearch
docker compose ps             # ambos devem estar healthy

./mvnw spring-boot:run
```

Confirmar no log de inicialização:
- Flyway aplicando migrations até **V14** sem erro
- Aplicação subindo na porta **8080**

Sanidade:

```bash
curl http://localhost:8080/v3/api-docs > /dev/null && echo OK
```

Swagger UI: <http://localhost:8080/swagger-ui.html>

### 2.2 Apontar o app para o backend

O app **não** acessa `localhost` — precisa do IP da máquina na rede local.

Descobrir o IP:

```bash
ipconfig            # Windows: procurar "Endereço IPv4" do adaptador ativo
```

Editar `digitalizador-app/app.json` → `expo.extra.apiUrl` com esse IP:

```json
    "extra": {
      "apiUrl": "http://SEU_IP_AQUI:8080",
```

> Valor commitado hoje: `http://192.168.3.8:8080`. Se seu IP for outro, **o app não conecta** e todas as telas ficam vazias — é a causa mais comum de "não funciona nada".

Verificar do próprio celular, pelo navegador: `http://SEU_IP:8080/swagger-ui.html` deve abrir. Se não abrir, é firewall do Windows bloqueando a porta 8080 ou dispositivo em outra rede.

### 2.3 App

```bash
cd digitalizador-app
git checkout feature/app-google-drive-oauth
npm install
npm run android      # ou npm run ios — build nativo, necessário na primeira vez
```

Nas execuções seguintes, `npm start` basta (a menos que `app.json` mude).

---

## 3. Criar a conta habilitada a criar salas

Só contas criadas pelo endpoint interno podem criar salas (`can_create_rooms = true`). Usuários registrados pelo app entram como membros.

```bash
curl -X POST http://localhost:8080/internal/setup \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "+5543999999999",
    "name": "Master Teste",
    "password": "senha123",
    "internalKey": "chave-criacao-master"
  }'
```

Resposta esperada: `{"canCreateRooms":"true","phone":"+5543999999999"}`

> `internalKey` vem de `app.internal.key` em `application.yml` (default de dev: `chave-criacao-master`; sobrescrevível por `APP_INTERNAL_KEY`).

Repetir o comando com outro telefone se quiser uma segunda conta master para testar isolamento entre criadores.

---

## 4. Roteiro A — Sala SharePoint (provider de credenciais)

Valida o caminho `CREDENTIALS`: formulário dinâmico, sala já nasce conectada.

**Credenciais para preencher:** estão em `digitalizador-backend/src/main/resources/application.yml`, em `app.storage.azure` (`client-id`, `tenant-id`, `secret-key`) e `app.storage.sharepoint` (`site-id`, `drive-id`).

| # | Ação | Resultado esperado |
| --- | --- | --- |
| A1 | Abrir o app, login `+5543999999999` / `senha123` | Entra e cai direto em **Minhas salas** (não na Home) |
| A2 | Observar a tela | Lista vazia; botões **Entrar com código** e **Criar nova sala** visíveis |
| A3 | Tocar em **Criar nova sala** | Lista de provedores carrega do backend: SharePoint e Google Drive, ambos habilitados |
| A4 | Preencher nome "Congregação Central" e selecionar **SharePoint** | Aparecem exatamente 5 campos: Client ID, Tenant ID, Secret Key (mascarado), Site ID, Drive ID |
| A5 | Deixar um campo obrigatório vazio | Botão **Criar sala** permanece desabilitado |
| A6 | Preencher tudo com os valores do `application.yml` e criar | Sala criada; vai para o detalhe com status **Conectada** e um código de acesso no formato `XXXX-XXXX` |
| A7 | Tocar em **Usar esta sala** | Home carrega sem erro |
| A8 | Aba **Pastas** | Lista as pastas reais do SharePoint |
| A9 | Criar uma pasta pelo app | Pasta aparece na listagem e no SharePoint web |
| A10 | Renomear e depois excluir essa pasta | Ambas as operações refletem no SharePoint |
| A11 | Aba **Escanear** → digitalizar/escolher um documento → salvar em uma pasta | Upload conclui; documento aparece na Home |
| A12 | Abrir o documento | Preview/download funciona; miniatura carregada |
| A13 | Aba **Buscar** → buscar uma palavra do conteúdo do documento | Documento retorna (indexação Elasticsearch) |
| A14 | Excluir o documento pelo app | Some da lista e do SharePoint |
| A15 | **Perfil** | Mostra o código de acesso da sala (você é MASTER) |

**Critério de aprovação do roteiro A:** o fluxo SharePoint funciona igual ao comportamento anterior à refatoração — nenhuma regressão.

---

## 5. Roteiro B — Sala Google Drive (provider OAuth)

Valida o caminho `OAUTH`: sala nasce pendente e é conectada por login na conta Google.

| # | Ação | Resultado esperado |
| --- | --- | --- |
| B1 | **Minhas salas** → **Criar nova sala** | Google Drive aparece **habilitado** |
| B2 | Nome "Drive Teste", selecionar **Google Drive** | **Nenhum campo de credencial** é pedido; texto explica que a autorização vem depois |
| B3 | Criar a sala | Detalhe abre com status **Aguardando conexão** e botão **Conectar conta Google** |
| B4 | Tocar em **Conectar conta Google** | Navegador abre na tela de consentimento do Google |
| B5 | Autorizar com uma conta da lista de test users | O navegador **fecha sozinho** e volta ao app |
| B6 | Observar o detalhe da sala | Status vira **Conectada** e aparece "Conectada como \<e-mail\>" |
| B7 | Abrir o Google Drive dessa conta (web) | Existe a pasta **"Digitalizador - Drive Teste"** na raiz |
| B8 | No app: **Usar esta sala** → aba **Pastas** → criar pasta "2026" | Pasta criada **dentro** de "Digitalizador - Drive Teste" no Drive |
| B9 | Digitalizar e salvar um documento em "2026" | Arquivo aparece no Drive, dentro de "2026" |
| B10 | Ver o card do documento no app | Miniatura carregada (`thumbnailLink` do Drive) |
| B11 | Abrir/baixar o documento | Conteúdo correto |
| B12 | **Buscar** por uma palavra do conteúdo | Documento retorna — busca independe do provider |
| B13 | Renomear a pasta "2026" pelo app | Nome muda no Drive |
| B14 | Excluir o documento pelo app | Some do Drive |

> **Limitação conhecida do escopo `drive.file`:** o app só enxerga o que ele mesmo criou. Pastas pré-existentes do seu Drive **não** aparecem na navegação — é o comportamento projetado, não um bug.

> **Consent screen em modo Testing:** o refresh token expira em **7 dias**. Se depois de uma semana a sala parar de funcionar, é isso — reconectar resolve (ver B15 abaixo).

---

## 6. Roteiro C — Revogação e reconexão

Valida o tratamento de `PROVIDER_AUTH_EXPIRED`.

| # | Ação | Resultado esperado |
| --- | --- | --- |
| C1 | Em <https://myaccount.google.com/permissions>, remover o acesso do app | — |
| C2 | No app, sala Drive ativa → aba **Pastas** (forçar refresh) | Erro tratado com mensagem de reconexão. **Sem crash, sem tela branca** |
| C3 | Ir ao detalhe da sala → **Reconectar conta** | Fluxo OAuth abre de novo |
| C4 | Autorizar | Sala volta a **Conectada**; pastas e documentos anteriores continuam acessíveis |

---

## 7. Roteiro D — Múltiplas salas e isolamento

O ponto central da arquitetura nova: um usuário, N salas, zero vazamento entre elas.

| # | Ação | Resultado esperado |
| --- | --- | --- |
| D1 | **Minhas salas** | Ambas as salas (SharePoint e Drive) listadas, com provider e papel de cada uma |
| D2 | Observar o card da sala ativa | Marcada como **Ativa** |
| D3 | Na Home, usar o seletor de sala no topo | Actionsheet lista as salas |
| D4 | Trocar da sala Drive para a SharePoint | Lista de documentos muda **imediatamente**; nenhum documento do Drive aparece |
| D5 | Trocar de volta | Documentos do Drive voltam; nenhum do SharePoint |
| D6 | Criar uma terceira sala SharePoint (mesmas credenciais, nome diferente) | Criada normalmente, com **código de acesso próprio** |
| D7 | Enviar um documento na sala 3 | Aparece só nela |
| D8 | Fechar o app completamente e reabrir | Volta autenticado, **na mesma sala que estava ativa** |

**Critério de aprovação:** em nenhum momento um documento ou pasta de uma sala aparece em outra.

---

## 8. Roteiro E — Usuário membro e permissões

| # | Ação | Resultado esperado |
| --- | --- | --- |
| E1 | Copiar o código de acesso da sala SharePoint (Perfil ou detalhe da sala) | — |
| E2 | Logout → **Registrar** com telefone novo, usando esse código | Conta criada; entra já vinculada à sala |
| E3 | **Perfil** | **Não** mostra código de acesso (é MEMBER) |
| E4 | Card da sala em **Minhas salas** | Papel exibido como **Membro** |
| E5 | Aba **Pastas** | Lista as pastas normalmente (leitura é permitida a membros) |
| E6 | Tentar **criar** uma pasta | Erro: "Apenas o master da sala pode executar esta operação." Sem crash |
| E7 | Enviar um documento | **Permitido** — membros digitalizam |
| E8 | Buscar documentos | Vê os documentos da sala, inclusive os enviados pelo master |
| E9 | **Minhas salas** → botão **Criar nova sala** | **Não aparece** (conta sem `canCreateRooms`) |
| E10 | Entrar com o código da sala Drive também | Passa a participar das duas; alterna entre elas pelo seletor |
| E11 | Tentar entrar de novo com o mesmo código | Erro: "Você já participa desta sala." |
| E12 | Tentar entrar com um código inexistente (`ZZZZ-9999`) | Erro: "Código de acesso inválido." |

---

## 9. Roteiro F — Bordas e erros de contrato

Testes via `curl`, sem o app. Pegar o token no login:

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone":"+5543999999999","password":"senha123"}' | jq -r .accessToken)

ROOM=$(curl -s http://localhost:8080/rooms -H "Authorization: Bearer $TOKEN" | jq -r '.[0].id')
```

| # | Comando | Resposta esperada |
| --- | --- | --- |
| F1 | `curl -s http://localhost:8080/folders?storageProvider=sharepoint -H "Authorization: Bearer $TOKEN"` | **400** `{"message":"...","code":"MISSING_ROOM_HEADER"}` |
| F2 | Mesma chamada com `-H "X-Room-Id: $ROOM"` | **200** com as pastas |
| F3 | Mesma chamada com `-H "X-Room-Id: 00000000-0000-0000-0000-000000000000"` | **403** `code: NOT_ROOM_MEMBER` |
| F4 | Mesma chamada com `-H "X-Room-Id: abc"` | **400** `code: MISSING_ROOM_HEADER` |
| F5 | `curl -s http://localhost:8080/rooms` (sem `Authorization`) | **401/403** |
| F6 | `GET /providers` autenticado | SharePoint com 5 campos e `authMode: CREDENTIALS`; Google Drive com `fields: []` e `authMode: OAUTH`; ambos `available: true` |
| F7 | `POST /rooms` com `storageProvider: "sharepoint"` e `credentials: null` | **400** `code: CREDENTIALS_REQUIRED` |
| F8 | `POST /rooms` com `storageProvider: "dropbox"` | **400** — provedor inválido |
| F9 | `POST /rooms` com token de um MEMBER | **403** `code: ROOM_CREATION_NOT_ALLOWED` |
| F10 | `GET /rooms/{id}/storage/oauth/url` numa sala **SharePoint** | **400** `code: PROVIDER_NOT_OAUTH` |
| F11 | `GET /rooms/{id}/storage/oauth/url` com token de MEMBER | **403** `code: ROOM_MASTER_REQUIRED` |
| F12 | `GET /storage/oauth/google/callback?state=lixo&code=x` | Redirect 302 para `digitalizador://oauth/done?status=error...` — nunca 500 |

O item F12 é o mais importante da lista: prova que o `state` assinado barra um callback forjado.

---

## 10. Troubleshooting

| Sintoma | Causa provável | Correção |
| --- | --- | --- |
| Todas as telas vazias, nada carrega | `apiUrl` com IP errado em `app.json` | Corrigir o IP; testar `http://IP:8080/swagger-ui.html` no navegador do celular |
| Backend responde no PC, não no celular | Firewall do Windows na porta 8080 | Liberar a porta para rede privada |
| Login funciona, listas vazias | Sem sala ativa | Abrir **Minhas salas** e selecionar/criar uma |
| Erro 400 `MISSING_ROOM_HEADER` no app | Sala ativa perdida no storage | Selecionar a sala de novo em **Minhas salas** |
| Browser do Google abre e não volta ao app | App rodando no Expo Go, ou scheme não registrado | Rodar via dev client (`npm run android`); confirmar `"scheme": "digitalizador"` em `app.json` |
| Google: "app não verificado" / acesso bloqueado | Conta fora dos test users | Adicionar a conta no OAuth consent screen |
| Sala Drive parou de funcionar depois de dias | Refresh token expirado (consent em Testing, 7 dias) | **Reconectar conta** no detalhe da sala |
| Pastas do meu Drive não aparecem | Comportamento do escopo `drive.file` | Esperado — o app só vê o que criou |
| Flyway falha ao subir | Banco com schema antigo | `docker compose down -v && docker compose up -d` |
| Busca não retorna nada | Elasticsearch não subiu | `docker compose logs elasticsearch`; conferir `curl localhost:9200` |
| Documento enviado não aparece na busca | Indexação falhou (upload continua OK) | Ver o log do backend em `[createDocument]`; documento é reindexado depois |

---

## 11. Reset do ambiente

Zerar tudo (banco, índices e vínculos) para repetir o roteiro do começo:

```bash
cd digitalizador-backend
docker compose down -v
docker compose up -d
./mvnw spring-boot:run
```

Depois, refazer o passo 3 (criar a conta master). No app: **Perfil → Sair**, para limpar token e sala ativa do secure storage.

Pastas criadas no SharePoint e no Google Drive **não** são apagadas pelo reset — remover manualmente se atrapalhar.

---

## 12. Referência rápida da API

| Rota | Método | Auth | `X-Room-Id` | Função |
| --- | --- | --- | --- | --- |
| `/internal/setup` | POST | `internalKey` | — | Cria conta habilitada a criar salas |
| `/auth/login` | POST | — | — | Login |
| `/auth/register` | POST | — | — | Registro com código de acesso |
| `/providers` | GET | JWT | — | Metadados dos provedores |
| `/rooms` | GET | JWT | — | Minhas salas |
| `/rooms` | POST | JWT | — | Criar sala (exige `canCreateRooms`) |
| `/rooms/join` | POST | JWT | — | Entrar via código |
| `/rooms/{id}` | GET | JWT | — | Detalhe (accessCode só para MASTER) |
| `/rooms/{id}/credentials` | PUT | JWT | — | Atualizar credenciais (MASTER) |
| `/rooms/{id}/storage/oauth/url` | GET | JWT | — | URL de consentimento (MASTER, provider OAUTH) |
| `/storage/oauth/google/callback` | GET | pública (state assinado) | — | Callback do Google |
| `/folders` | GET | JWT | **sim** | Listar pastas |
| `/folders` | POST | JWT | **sim** | Criar pasta (MASTER da sala) |
| `/folders/{itemId}` | PATCH / DELETE | JWT | **sim** | Renomear / excluir pasta (MASTER) |
| `/document` | POST | JWT | **sim** | Upload (multipart) |
| `/document` | GET | JWT | **sim** | Listar paginado |
| `/document/search` | GET | JWT | **sim** | Busca textual |
| `/document/{id}/download` | GET | JWT | **sim** | Download |
| `/document/{id}` | DELETE | JWT | **sim** | Excluir |

> Atenção ao singular: a rota de documentos é **`/document`**, não `/documents`.

**Códigos de erro do domínio:** `MISSING_ROOM_HEADER` (400), `NOT_ROOM_MEMBER` (403), `ROOM_MASTER_REQUIRED` (403), `ROOM_CREATION_NOT_ALLOWED` (403), `CREDENTIALS_REQUIRED` (400), `INVALID_ACCESS_CODE` (404), `ALREADY_ROOM_MEMBER` (409), `ROOM_NOT_CONNECTED` (409), `PROVIDER_AUTH_EXPIRED` (409), `PROVIDER_NOT_OAUTH` (400), `INVALID_OAUTH_STATE` (400).

---

## 13. Checklist de aprovação

Marcar apenas o que foi executado e passou:

- [ ] **A** — SharePoint completo, sem regressão
- [ ] **B** — Google Drive conectado, com CRUD de pastas e documentos
- [ ] **C** — Revogação tratada e reconexão funcionando
- [ ] **D** — Múltiplas salas sem vazamento de dados
- [ ] **E** — Permissões de membro respeitadas
- [ ] **F** — Bordas de contrato retornando os códigos certos

---

## Nota de segurança antes de qualquer deploy

`application.yml` está com valores reais commitados como default: `client-secret` do Google (`app.storage.google.client-secret`), segredo do SharePoint (`app.storage.azure.secret-key`), segredo do JWT e senha do banco. Serve para testar local, mas **rotacionar esses segredos e passá-los só por variável de ambiente** antes de expor o backend fora da sua máquina — qualquer um com acesso ao repositório tem hoje as credenciais de produção do SharePoint e o client secret do OAuth.
