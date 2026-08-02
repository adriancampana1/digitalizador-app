# Fase 2 — App: Paridade com o Backend de Salas — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer o app React Native cobrir 100% do que o backend da Fase 1 expõe — salas N:N, papel por sala, header `X-Room-Id`, criação de sala com formulário dinâmico por provider — sem nenhum provider hardcoded na UI.

**Architecture:** O app hoje assume 1 tenant por usuário (`user.tenantId`, `user.role`) — ambos deixaram de existir no backend. Substituímos por um `roomStore` (Zustand) com `activeRoomId` persistido em `expo-secure-store`, um interceptor Axios que injeta `X-Room-Id`, e a feature `features/room/` no lugar de `features/tenant/`. Todas as queryKeys do React Query passam a incluir a sala ativa para não vazar cache entre salas.

**Tech Stack:** React Native 0.81 / Expo 54, TypeScript, Zustand, TanStack Query v5, Axios, React Navigation (stack + bottom tabs), Gluestack UI + NativeWind, expo-secure-store.

## Global Constraints

- Seguir a estrutura existente: `src/features/<domínio>/{types,http,hooks,components,screens}`, componentes base `AppContainer`/`AppText`/`AppInput`/`AppButton`/`AppSpacer`, tokens de `@/theme`, ícones `lucide-react-native`.
- HTTP service: classe implementando uma interface `...PropsType` + `export default new X()` (padrão de `folderHttpService` / `documentHttpService`).
- Hooks de dados: TanStack Query em `features/<f>/hooks/useX.ts`, com objeto de chaves exportado (padrão de `useFolders` / `useInfiniteDocuments`).
- `isApiError` vem de `@/utils/api`. Aliases: `@/` → `src/`, `@configs/` → `src/configs/`.
- Textos de UI em português.
- **O projeto não tem infraestrutura de testes automatizados** (spec: montá-la está fora de escopo). O gate de verificação de cada task é: `npx tsc --noEmit` sem erros + `npx eslint src --ext .ts,.tsx` sem erros + a verificação manual descrita na task. Nunca declare uma task pronta sem rodar os dois comandos e ver a saída limpa.
- Backend precisa estar rodando (`digitalizador-backend`: `docker compose up -d && ./mvnw spring-boot:run`) para as verificações manuais.
- Contrato do backend (Fase 1, já implementado — não alterar): `GET /rooms`, `POST /rooms`, `POST /rooms/join`, `GET /rooms/{id}`, `PUT /rooms/{id}/credentials`, `GET /providers`. Rotas de `/documents` e `/folders` exigem header `X-Room-Id`. Erros no formato `{ "message": string, "code": string }`.
- Commits frequentes. Branch: criar `feature/app-salas-multi-provider` a partir de `main` no repo `digitalizador-app`.

---

### Task 1: Tipos e serviço HTTP de salas e providers

**Files:**

- Create: `src/features/room/types/index.ts`
- Create: `src/features/room/http/roomHttpService.ts`
- Modify: `src/features/document/types/index.ts` (corrigir enum `StorageProvider`)

**Interfaces:**

- Consumes: `apiClient` de `@/api`, `ApiError`/`ApiResponse` de `@/api`.
- Produces:
  - `type RoomRole = 'MASTER' | 'MEMBER'`
  - `type AuthMode = 'CREDENTIALS' | 'OAUTH'`
  - `type ConnectionStatus = 'PENDING' | 'CONNECTED' | 'DISCONNECTED'`
  - `interface Room { id, name, storageProvider, authMode, connectionStatus, role, accessCode, baseFolderPath, status }`
  - `interface ProviderField { name, label, secret, required }`
  - `interface ProviderMetadata { id, displayName, authMode, available, fields }`
  - `interface CreateRoomPayload { name, storageProvider, baseFolderPath?, credentials? }`
  - `roomHttpService` (default export) com: `listMyRooms()`, `createRoom(payload)`, `joinRoom(accessCode)`, `getRoom(roomId)`, `updateCredentials(roomId, credentials)`, `listProviders()`

- [x] **Step 1: Criar a branch**

```bash
cd digitalizador-app
git checkout -b feature/app-salas-multi-provider
```

- [x] **Step 2: Corrigir o enum StorageProvider**

Em `src/features/document/types/index.ts`, o valor de `google_drive` está errado (`'google-drive'`) e há valores que o backend não suporta. Substituir o enum por:

```typescript
export enum StorageProvider {
  sharepoint = 'sharepoint',
  google_drive = 'google_drive',
  onedrive = 'onedrive',
}
```

Rodar `npx tsc --noEmit` e corrigir os usos que quebrarem (referências a `StorageProvider.dropbox` / `StorageProvider.local`, se houver).

- [x] **Step 3: Criar os tipos da feature room**

`src/features/room/types/index.ts`:

```typescript
export type RoomRole = 'MASTER' | 'MEMBER';

export type AuthMode = 'CREDENTIALS' | 'OAUTH';

export type ConnectionStatus = 'PENDING' | 'CONNECTED' | 'DISCONNECTED';

export interface Room {
  id: string;
  name: string;
  /** Identificador canônico do provider: 'sharepoint' | 'google_drive' | 'onedrive' */
  storageProvider: string;
  authMode: AuthMode;
  connectionStatus: ConnectionStatus;
  role: RoomRole;
  /** Preenchido apenas quando role === 'MASTER' */
  accessCode: string | null;
  baseFolderPath: string | null;
  status: string;
}

export interface ProviderField {
  name: string;
  label: string;
  secret: boolean;
  required: boolean;
}

export interface ProviderMetadata {
  id: string;
  displayName: string;
  authMode: AuthMode;
  available: boolean;
  fields: ProviderField[];
}

export interface CreateRoomPayload {
  name: string;
  storageProvider: string;
  baseFolderPath?: string;
  /** Obrigatório para providers CREDENTIALS; omitido para OAUTH. */
  credentials?: Record<string, string>;
}
```

- [x] **Step 4: Criar o serviço HTTP**

`src/features/room/http/roomHttpService.ts`:

```typescript
import type { ApiError, ApiResponse } from '@/api';
import { apiClient } from '@/api';

import type { CreateRoomPayload, ProviderMetadata, Room } from '../types';

interface RoomHttpServicePropsType {
  listMyRooms: () => Promise<ApiResponse<Room[]> | ApiError>;
  createRoom: (
    payload: CreateRoomPayload
  ) => Promise<ApiResponse<Room> | ApiError>;
  joinRoom: (accessCode: string) => Promise<ApiResponse<Room> | ApiError>;
  getRoom: (roomId: string) => Promise<ApiResponse<Room> | ApiError>;
  updateCredentials: (
    roomId: string,
    credentials: Record<string, string>
  ) => Promise<void>;
  listProviders: () => Promise<ApiResponse<ProviderMetadata[]> | ApiError>;
}

class RoomHttpService implements RoomHttpServicePropsType {
  async listMyRooms(): Promise<ApiResponse<Room[]> | ApiError> {
    return apiClient.get('/rooms');
  }

  async createRoom(
    payload: CreateRoomPayload
  ): Promise<ApiResponse<Room> | ApiError> {
    return apiClient.post('/rooms', payload);
  }

  async joinRoom(accessCode: string): Promise<ApiResponse<Room> | ApiError> {
    return apiClient.post('/rooms/join', { accessCode });
  }

  async getRoom(roomId: string): Promise<ApiResponse<Room> | ApiError> {
    return apiClient.get(`/rooms/${roomId}`);
  }

  async updateCredentials(
    roomId: string,
    credentials: Record<string, string>
  ): Promise<void> {
    await apiClient.put(`/rooms/${roomId}/credentials`, { credentials });
  }

  async listProviders(): Promise<ApiResponse<ProviderMetadata[]> | ApiError> {
    return apiClient.get('/providers');
  }
}

export default new RoomHttpService();
```

- [x] **Step 5: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros.
Run: `npx eslint src --ext .ts,.tsx`
Expected: sem erros.

- [x] **Step 6: Commit**

```bash
git add src/features/room src/features/document/types/index.ts
git commit -m "feat: tipos e servico HTTP de salas e providers"
```

---

### Task 2: roomStore + injeção do header X-Room-Id

**Files:**

- Create: `src/store/room/types.ts`
- Create: `src/store/room/roomStore.ts`
- Create: `src/store/room/index.ts`
- Modify: `src/api/interceptors.ts` (ler sala ativa e injetar header)
- Modify: `src/api/index.ts` (exportar helpers de sala ativa)
- Modify: `src/hooks/index.ts` (exportar `useRoom`)

**Interfaces:**

- Consumes: `roomHttpService` (Task 1), `Room` (Task 1).
- Produces:
  - `getActiveRoomId(): Promise<string | null>`, `setActiveRoomIdStorage(id: string): Promise<void>`, `clearActiveRoomId(): Promise<void>` (em `src/api/interceptors.ts`, junto dos helpers de token — mesmo padrão)
  - `useRoomStore` / `useRoom` com estado `{ rooms: Room[]; activeRoomId: string | null; isLoading: boolean }` e ações `loadRooms(): Promise<void>`, `setActiveRoom(roomId: string): Promise<void>`, `rehydrateActiveRoom(): Promise<void>`, `clearRooms(): Promise<void>`
  - Seletor derivado exportado: `useActiveRoom(): Room | null`

**Por que o header vem do SecureStore e não do store Zustand:** o interceptor do Axios é assíncrono e vive fora do React; ler do storage evita ciclo de dependência com o store (mesmo motivo do `authCallback` existente). O store escreve no storage sempre que a sala ativa muda.

- [x] **Step 1: Helpers de storage no interceptors.ts**

Em `src/api/interceptors.ts`, adicionar após os helpers de usuário:

```typescript
const ACTIVE_ROOM_KEY = 'active_room_id';

export async function getActiveRoomId(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(ACTIVE_ROOM_KEY);
  } catch {
    return null;
  }
}

export async function setActiveRoomIdStorage(roomId: string): Promise<void> {
  await SecureStore.setItemAsync(ACTIVE_ROOM_KEY, roomId);
}

export async function clearActiveRoomId(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(ACTIVE_ROOM_KEY);
  } catch {
    //
  }
}
```

E no `handleRequestInterceptor`, injetar o header:

```typescript
async function handleRequestInterceptor(
  config: InternalAxiosRequestConfig
): Promise<InternalAxiosRequestConfig> {
  const token = await getAuthToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const roomId = await getActiveRoomId();
  if (roomId) {
    config.headers['X-Room-Id'] = roomId;
  }

  return config;
}
```

- [x] **Step 2: Exportar no barrel da api**

Em `src/api/index.ts`:

```typescript
export { apiClient } from './client';
export {
  clearAuthToken,
  setAuthToken,
  getActiveRoomId,
  setActiveRoomIdStorage,
  clearActiveRoomId,
} from './interceptors';
export { isApiError, createApiError, AUTH_TOKEN_KEY } from './types';

export type { ApiError, ApiResponse } from './types';
```

- [x] **Step 3: Criar o roomStore**

`src/store/room/types.ts`:

```typescript
import type { Room } from '@/features/room/types';

export type RoomState = {
  rooms: Room[];
  activeRoomId: string | null;
  isLoading: boolean;
};

export type RoomActions = {
  loadRooms: () => Promise<void>;
  setActiveRoom: (roomId: string) => Promise<void>;
  rehydrateActiveRoom: () => Promise<void>;
  clearRooms: () => Promise<void>;
};

export type RoomStore = RoomState & RoomActions;
```

`src/store/room/roomStore.ts`:

```typescript
import { create } from 'zustand';

import {
  clearActiveRoomId,
  getActiveRoomId,
  setActiveRoomIdStorage,
} from '@/api';
import roomHttpService from '@/features/room/http/roomHttpService';
import { isApiError } from '@/utils/api';

import type { RoomStore } from './types';

export const useRoomStore = create<RoomStore>()((set, get) => ({
  rooms: [],
  activeRoomId: null,
  isLoading: false,

  loadRooms: async () => {
    set({ isLoading: true });
    try {
      const response = await roomHttpService.listMyRooms();
      if (isApiError(response)) throw new Error(response.message);

      const rooms = response.data;
      const current = get().activeRoomId;
      const isCurrentValid = rooms.some(room => room.id === current);
      const nextActive = isCurrentValid ? current : (rooms[0]?.id ?? null);

      if (nextActive && nextActive !== current) {
        await setActiveRoomIdStorage(nextActive);
      }
      if (!nextActive) {
        await clearActiveRoomId();
      }

      set({ rooms, activeRoomId: nextActive, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  setActiveRoom: async roomId => {
    await setActiveRoomIdStorage(roomId);
    set({ activeRoomId: roomId });
  },

  rehydrateActiveRoom: async () => {
    const stored = await getActiveRoomId();
    if (stored) set({ activeRoomId: stored });
  },

  clearRooms: async () => {
    await clearActiveRoomId();
    set({ rooms: [], activeRoomId: null });
  },
}));

export const useActiveRoom = () =>
  useRoomStore(
    state => state.rooms.find(r => r.id === state.activeRoomId) ?? null
  );
```

`src/store/room/index.ts`:

```typescript
export { useRoomStore, useActiveRoom } from './roomStore';
export type { RoomStore } from './types';
```

- [x] **Step 4: Expor o hook**

Em `src/hooks/index.ts`, adicionar junto dos outros re-exports:

```typescript
import { useRoomStore } from '@/store/room';

/**
 * Hook para acessar o estado e ações de salas (rooms)
 */
export const useRoom = useRoomStore;

export { useActiveRoom } from '@/store/room';
```

- [x] **Step 5: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros.
Run: `npx eslint src --ext .ts,.tsx`
Expected: sem erros.

- [x] **Step 6: Commit**

```bash
git add src/store/room src/api src/hooks/index.ts
git commit -m "feat: roomStore com sala ativa persistida e header X-Room-Id"
```

---

### Task 3: Adequar autenticação ao novo contrato (canCreateRooms)

**Files:**

- Modify: `src/features/auth/types/index.ts`
- Modify: `src/store/auth/authStore.ts` (logout limpa salas; login/register carregam salas)
- Modify: `src/store/auth/types.ts`
- Modify: `src/store/app/appStore.ts` (rehydrate da sala ativa no boot)
- Delete: `src/hooks/useViewOnlyMode.ts`
- Modify: `src/hooks/index.ts` (remover export de `useViewOnlyMode`)

**Interfaces:**

- Consumes: `useRoomStore` (Task 2).
- Produces:
  - `AuthResponse` / `User` sem `tenantId` e sem `role`; com `canCreateRooms: boolean`
  - `AuthActions` sem `skipSetup`; `AuthState` sem `setupSkipped`

**Contexto:** o backend removeu `role` e `tenantId` do usuário e do JWT (migration V13). `useViewOnlyMode` e `setupSkipped` existiam só para o gate "master sem tenant" — o novo gate é "usuário sem nenhuma sala", tratado na Task 7.

- [x] **Step 1: Tipos de auth**

`src/features/auth/types/index.ts` — substituir `AuthResponse` e `User`:

```typescript
export interface AuthResponse {
  accessToken: string;
  name: string;
  phone: string;
  canCreateRooms: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  phone: string;
  name: string;
  status: string;
  canCreateRooms: boolean;
  createdAt: string;
  updatedAt: string;
}
```

(Manter `AuthHttpServicePropsType` como está — as assinaturas não mudam.)

- [x] **Step 2: authStore**

Em `src/store/auth/authStore.ts`:

- remover o campo `setupSkipped` do estado inicial e de todos os `set({...})`
- remover a ação `skipSetup`
- após o `set(...)` de sucesso em `login` e em `register`, carregar as salas:

```typescript
await useRoomStore.getState().loadRooms();
```

(import: `import { useRoomStore } from '@/store/room';`)

- em `logout`, limpar as salas antes do `set`:

```typescript
  logout: async () => {
    await Promise.all([clearAuthToken(), clearAuthUser()]);
    await useRoomStore.getState().clearRooms();
    set({
      user: null,
      token: null,
      isAuthenticated: false,
    });
  },
```

Em `src/store/auth/types.ts`: remover `setupSkipped` de `AuthState` e `skipSetup` de `AuthActions`.

- [x] **Step 3: appStore rehidrata sala ativa e salas**

Em `src/store/app/appStore.ts`, dentro de `initializeApp`, depois de `await useAuthStore.getState().rehydrate();`:

```typescript
if (useAuthStore.getState().isAuthenticated) {
  await useRoomStore.getState().rehydrateActiveRoom();
  await useRoomStore.getState().loadRooms();
}
```

(import: `import { useRoomStore } from '@/store/room';`)

- [x] **Step 4: Remover useViewOnlyMode**

Deletar `src/hooks/useViewOnlyMode.ts` e o bloco de export correspondente em `src/hooks/index.ts`. Rodar `npx tsc --noEmit` — os consumidores (`ProfileScreen`, `AppNavigator`) vão quebrar; eles são corrigidos nas Tasks 7 e 8. Para manter o build verde neste commit, aplicar já as correções mínimas:

- `src/navigation/AppNavigator.tsx`: no listener do tab `Scan`, trocar a checagem `isViewOnly` por:

```typescript
const activeRoomId = useRoomStore.getState().activeRoomId;
if (!activeRoomId) {
  Alert.alert(
    'Nenhuma sala ativa',
    'Entre em uma sala ou crie uma para digitalizar documentos.',
    [{ text: 'OK' }]
  );
  return;
}
```

(remover o import de `useAuthStore` se ficar sem uso; importar `useRoomStore` de `@/store/room`)

- `src/features/profile/screens/index.tsx`: remover `useViewOnlyMode` do import de `@/hooks` e a variável `isViewOnly`; trocar `const isMaster = user?.role === 'MASTER';` por:

```typescript
const activeRoom = useActiveRoom();
const isMaster = activeRoom?.role === 'MASTER';
```

e o `useEffect` que buscava `tenantHttpService.getMyTenant()` por:

```typescript
useEffect(() => {
  setAccessCode(activeRoom?.accessCode ?? null);
}, [activeRoom]);
```

removendo `isLoadingCode`/`setIsLoadingCode` se ficarem sem uso, e o import de `tenantHttpService`.

- [x] **Step 5: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros.
Run: `npx eslint src --ext .ts,.tsx`
Expected: sem erros.

- [x] **Step 6: Commit**

```bash
git add -A src
git commit -m "refactor: auth sem role/tenantId; canCreateRooms e salas no boot"
```

---

### Task 4: Hooks de dados escopados pela sala ativa

**Files:**

- Modify: `src/features/folder/hooks/useFolders.ts`
- Modify: `src/features/folder/hooks/useFolderList.ts`
- Modify: `src/features/folder/hooks/useFolderPicker.ts`
- Modify: `src/features/document/hooks/useInfiniteDocuments.ts`
- Modify: `src/features/document/hooks/useFindAllDocuments.ts`
- Modify: `src/features/document/hooks/useFindDocumentsByFolder.ts`
- Modify: `src/features/document/hooks/useSearchDocuments.ts`

**Interfaces:**

- Consumes: `useRoomStore` (Task 2).
- Produces: todas as chaves de query passam a começar por `['room', activeRoomId, ...]`; queries desabilitadas quando não há sala ativa.

**Por quê:** sem isso, ao trocar de sala o React Query serve o cache da sala anterior — documentos de uma instituição apareceriam em outra.

- [x] **Step 1: Padrão a aplicar em cada hook**

Exemplo com `useFolders.ts` (aplicar o mesmo padrão nos demais):

```typescript
import { useQuery } from '@tanstack/react-query';

import { type StorageProvider } from '@/features/document/types';
import { useRoomStore } from '@/store/room';
import { isApiError } from '@/utils/api';

import folderHttpService from '../http/folderHttpService';

export const folderKeys = {
  all: (roomId: string, provider: StorageProvider) =>
    ['room', roomId, 'folders', provider] as const,
  list: (roomId: string, provider: StorageProvider, folderPath: string) =>
    [...folderKeys.all(roomId, provider), folderPath] as const,
};

export const useFolders = (provider: StorageProvider, folderPath: string) => {
  const activeRoomId = useRoomStore(state => state.activeRoomId);

  return useQuery({
    queryKey: folderKeys.list(activeRoomId ?? 'none', provider, folderPath),
    queryFn: async () => {
      const response = await folderHttpService.listFolders({
        provider,
        folderPath,
      });
      if (isApiError(response)) throw new Error(response.message);
      return response.data.folders;
    },
    enabled: !!folderPath && !!activeRoomId,
    select: data => data,
  });
};
```

`useInfiniteDocuments.ts`:

```typescript
export const infiniteDocumentKeys = {
  all: (roomId: string) => ['room', roomId, 'documents', 'infinite'] as const,
};

export function useInfiniteDocuments() {
  const activeRoomId = useRoomStore(state => state.activeRoomId);
  // ...
    queryKey: infiniteDocumentKeys.all(activeRoomId ?? 'none'),
    enabled: !!activeRoomId,
  // ...
}
```

Ajustar o parâmetro genérico de `queryKey` do `useInfiniteQuery` de `typeof infiniteDocumentKeys.all` para `ReturnType<typeof infiniteDocumentKeys.all>`.

Aplicar o mesmo em `useFindAllDocuments`, `useFindDocumentsByFolder`, `useSearchDocuments`, `useFolderList`, `useFolderPicker`: prefixo `['room', roomId, ...]` na key e `enabled: !!activeRoomId && <condição original>`.

- [x] **Step 2: Corrigir as invalidações das mutations**

Em `useCreateFolder`, `useRenameFolder`, `useDeleteFolder`, `useDeleteDocument`, `useUploadScannedDocument`, `useRefreshThumbnail`: as chamadas `invalidateQueries({ queryKey: ['folders'] })` / `['documents']` não batem mais com as novas chaves. Trocar por invalidação por predicado, que continua funcionando com o prefixo de sala:

```typescript
    onSuccess: () =>
      queryClient.invalidateQueries({
        predicate: query => query.queryKey.includes('folders'),
      }),
```

(para documentos, `.includes('documents')`).

Localizar todas as ocorrências antes de editar:

```bash
npx eslint --no-eslintrc --version >/dev/null 2>&1; grep -rn "invalidateQueries" src/
```

- [x] **Step 3: Limpar cache ao trocar de sala**

Em `src/store/room/roomStore.ts`, a troca de sala precisa derrubar o cache das queries da sala anterior. Como o store não deve depender do React, expor um callback registrável (mesmo padrão de `authCallback.ts`):

Create `src/api/roomCallback.ts`:

```typescript
type RoomChangeCallback = () => void;

let roomChangeCallback: RoomChangeCallback | null = null;

export function registerRoomChangeCallback(cb: RoomChangeCallback): void {
  roomChangeCallback = cb;
}

export function triggerRoomChange(): void {
  if (roomChangeCallback) {
    roomChangeCallback();
  }
}
```

Em `roomStore.setActiveRoom`, após o `set`:

```typescript
triggerRoomChange();
```

Em `App.tsx`, registrar o callback logo após criar o `queryClient`:

```typescript
registerRoomChangeCallback(() => {
  queryClient.removeQueries({
    predicate: query => query.queryKey[0] === 'room',
  });
});
```

(import: `import { registerRoomChangeCallback } from './src/api/roomCallback';`)

- [x] **Step 4: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros.
Run: `npx eslint src --ext .ts,.tsx`
Expected: sem erros.

- [x] **Step 5: Commit**

```bash
git add -A src App.tsx
git commit -m "refactor: queries escopadas pela sala ativa com limpeza de cache na troca"
```

---

### Task 5: Telas de listagem e entrada em sala

**Files:**

- Create: `src/features/room/components/RoomCard.tsx`
- Create: `src/features/room/screens/RoomListScreen.tsx`
- Create: `src/features/room/screens/JoinRoomScreen.tsx`
- Create: `src/features/room/hooks/useJoinRoom.ts`

**Interfaces:**

- Consumes: `roomHttpService` (Task 1), `useRoomStore` (Task 2), `useAppNavigation`, `useAppToast`.
- Produces:
  - `RoomCard` props: `{ room: Room; isActive: boolean; onPress: () => void }`
  - `RoomListScreen` (default export), `JoinRoomScreen` (default export)
  - `useJoinRoom()` → `{ join: (accessCode: string) => Promise<Room | null>; isLoading: boolean }`

- [x] **Step 1: Hook de entrada em sala**

`src/features/room/hooks/useJoinRoom.ts`:

```typescript
import { useState } from 'react';

import { useAppToast } from '@/hooks';
import { useRoomStore } from '@/store/room';
import { isApiError } from '@/utils/api';

import roomHttpService from '../http/roomHttpService';

import type { Room } from '../types';

export function useJoinRoom() {
  const [isLoading, setIsLoading] = useState(false);
  const loadRooms = useRoomStore(state => state.loadRooms);
  const setActiveRoom = useRoomStore(state => state.setActiveRoom);
  const { error: showError, success: showSuccess } = useAppToast();

  const join = async (accessCode: string): Promise<Room | null> => {
    setIsLoading(true);
    try {
      const response = await roomHttpService.joinRoom(accessCode.trim());
      if (isApiError(response)) throw response;

      const room = response.data;
      await loadRooms();
      await setActiveRoom(room.id);
      showSuccess(`Você entrou na sala ${room.name}.`);
      return room;
    } catch (err) {
      showError(isApiError(err) ? err.message : 'Falha ao entrar na sala.');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return { join, isLoading };
}
```

- [x] **Step 2: RoomCard**

`src/features/room/components/RoomCard.tsx`:

```typescript
import { Pressable, View } from 'react-native';

import { Check, Cloud, TriangleAlert } from 'lucide-react-native';

import { AppText } from '@/components/base/AppText';
import { colors } from '@/theme';

import type { Room } from '../types';

type RoomCardProps = {
  room: Room;
  isActive: boolean;
  onPress: () => void;
};

const CONNECTION_LABEL: Record<Room['connectionStatus'], string> = {
  CONNECTED: 'Conectada',
  PENDING: 'Aguardando conexão',
  DISCONNECTED: 'Desconectada',
};

export const RoomCard = ({ room, isActive, onPress }: RoomCardProps) => {
  const isHealthy = room.connectionStatus === 'CONNECTED';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Sala ${room.name}`}
      className={`rounded-2xl border p-4 active:opacity-70 ${
        isActive
          ? 'border-primary-500 bg-primary-50'
          : 'border-typography-100 bg-background-card'
      }`}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <AppText variant="h4" color="default" numberOfLines={1}>
            {room.name}
          </AppText>
          <View className="mt-1 flex-row items-center gap-1.5">
            <Cloud size={14} color={colors.typography[500]} />
            <AppText variant="bodySmall" color="muted">
              {room.storageProvider} · {room.role === 'MASTER' ? 'Master' : 'Membro'}
            </AppText>
          </View>
          <View className="mt-1 flex-row items-center gap-1.5">
            {isHealthy ? (
              <Check size={14} color={colors.success[600]} />
            ) : (
              <TriangleAlert size={14} color={colors.warning[600]} />
            )}
            <AppText
              variant="bodySmall"
              color={isHealthy ? 'success-700' : 'warning-700'}
            >
              {CONNECTION_LABEL[room.connectionStatus]}
            </AppText>
          </View>
        </View>
        {isActive && (
          <View className="rounded-full bg-primary-500 px-3 py-1">
            <AppText variant="caption" color="white">
              Ativa
            </AppText>
          </View>
        )}
      </View>
    </Pressable>
  );
};
```

Antes de usar os tokens, conferir os nomes reais em `src/theme/tokens/colors.ts` (`colors.success`, `colors.warning`, `colors.typography`) e as `color` aceitas pelo `AppText`; ajustar para os que existirem.

- [x] **Step 3: RoomListScreen**

`src/features/room/screens/RoomListScreen.tsx`:

```typescript
import { useCallback } from 'react';

import { FlatList, RefreshControl, View } from 'react-native';

import { Plus, LogIn } from 'lucide-react-native';

import { AppButton } from '@/components/base/AppButton';
import { AppContainer } from '@/components/base/AppContainer';
import { AppSpacer } from '@/components/base/AppSpacer';
import { AppText } from '@/components/base/AppText';
import { useAppNavigation, useAuth } from '@/hooks';
import { useRoomStore } from '@/store/room';

import { RoomCard } from '../components/RoomCard';

import type { Room } from '../types';

const RoomListScreen = () => {
  const navigation = useAppNavigation();
  const user = useAuth(state => state.user);
  const rooms = useRoomStore(state => state.rooms);
  const activeRoomId = useRoomStore(state => state.activeRoomId);
  const isLoading = useRoomStore(state => state.isLoading);
  const loadRooms = useRoomStore(state => state.loadRooms);
  const setActiveRoom = useRoomStore(state => state.setActiveRoom);

  const handleSelect = useCallback(
    async (room: Room) => {
      await setActiveRoom(room.id);
      navigation.navigate('App', {
        screen: 'AppTabs',
        params: { screen: 'Home' },
      });
    },
    [navigation, setActiveRoom]
  );

  const renderItem = useCallback(
    ({ item }: { item: Room }) => (
      <RoomCard
        room={item}
        isActive={item.id === activeRoomId}
        onPress={() => handleSelect(item)}
      />
    ),
    [activeRoomId, handleSelect]
  );

  return (
    <AppContainer flex backgroundColor="background-light" alignItems="stretch">
      <AppText variant="h2" color="primary-500" className="mt-8">
        Minhas salas
      </AppText>
      <AppSpacer size="xs" />
      <AppText variant="body" color="muted">
        Selecione a sala em que deseja trabalhar.
      </AppText>
      <AppSpacer size="lg" />

      <FlatList
        data={rooms}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View className="h-3" />}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadRooms} />
        }
        ListEmptyComponent={
          <AppText variant="body" color="muted" align="center">
            Você ainda não participa de nenhuma sala.
          </AppText>
        }
        showsVerticalScrollIndicator={false}
      />

      <AppSpacer size="lg" />
      <AppButton
        title="Entrar em uma sala"
        leftIcon={LogIn}
        variant="outline"
        fullWidth
        onPress={() => navigation.navigate('JoinRoom')}
        className="rounded-2xl"
      />
      {user?.canCreateRooms && (
        <>
          <AppSpacer size="sm" />
          <AppButton
            title="Criar nova sala"
            leftIcon={Plus}
            fullWidth
            onPress={() => navigation.navigate('CreateRoom')}
            className="rounded-2xl"
          />
        </>
      )}
    </AppContainer>
  );
};

export default RoomListScreen;
```

(As rotas `JoinRoom` / `CreateRoom` são registradas na Task 7 — o TypeScript vai reclamar até lá; a ordem correta é implementar a Task 7 logo em seguida, ou registrar as rotas primeiro se preferir manter o build verde a cada passo. **Recomendado:** fazer o Step 1 da Task 7 (tipos de navegação) antes de rodar a verificação desta task.)

- [x] **Step 4: JoinRoomScreen**

`src/features/room/screens/JoinRoomScreen.tsx`:

```typescript
import { useState } from 'react';

import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { AppButton } from '@/components/base/AppButton';
import { AppContainer } from '@/components/base/AppContainer';
import { AppInput } from '@/components/base/AppInput';
import { AppSpacer } from '@/components/base/AppSpacer';
import { AppText } from '@/components/base/AppText';
import { useAppNavigation } from '@/hooks';

import { useJoinRoom } from '../hooks/useJoinRoom';

const JoinRoomScreen = () => {
  const navigation = useAppNavigation();
  const { join, isLoading } = useJoinRoom();
  const [accessCode, setAccessCode] = useState('');

  const handleJoin = async () => {
    const room = await join(accessCode);
    if (room) {
      navigation.navigate('App', {
        screen: 'AppTabs',
        params: { screen: 'Home' },
      });
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppContainer
          flex
          backgroundColor="background-light"
          alignItems="stretch"
          paddingVertical="3xl"
        >
          <AppText variant="h2" color="primary-500" className="mt-8">
            Entrar em uma sala
          </AppText>
          <AppSpacer size="xs" />
          <AppText variant="body" color="muted">
            Informe o código de acesso que o master da sala compartilhou com
            você.
          </AppText>
          <AppSpacer size="2xl" />

          <AppInput
            label="Código de acesso *"
            placeholder="Ex: AB12-CD34"
            value={accessCode}
            onChangeText={setAccessCode}
            autoCapitalize="characters"
          />

          <AppSpacer size="xl" />
          <AppButton
            title="Entrar na sala"
            fullWidth
            onPress={handleJoin}
            isLoading={isLoading}
            isDisabled={isLoading || accessCode.trim().length === 0}
            className="rounded-2xl shadow-md"
          />
        </AppContainer>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default JoinRoomScreen;
```

- [x] **Step 5: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros (após o Step 1 da Task 7 estar aplicado).
Run: `npx eslint src --ext .ts,.tsx`
Expected: sem erros.

- [x] **Step 6: Commit**

```bash
git add src/features/room
git commit -m "feat: telas de listagem e entrada em sala"
```

---

### Task 6: Criação de sala com formulário dinâmico por provider

**Files:**

- Create: `src/features/room/hooks/useProviders.ts`
- Create: `src/features/room/components/ProviderPicker.tsx`
- Create: `src/features/room/components/ProviderCredentialsForm.tsx`
- Create: `src/features/room/screens/CreateRoomScreen.tsx`

**Interfaces:**

- Consumes: `roomHttpService.listProviders/createRoom` (Task 1), `useRoomStore` (Task 2).
- Produces:
  - `useProviders()` → query TanStack com `ProviderMetadata[]`; key `['providers']`
  - `ProviderPicker` props: `{ providers: ProviderMetadata[]; selectedId: string | null; onSelect: (provider: ProviderMetadata) => void }`
  - `ProviderCredentialsForm` props: `{ fields: ProviderField[]; values: Record<string, string>; onChange: (name: string, value: string) => void }`
  - `CreateRoomScreen` (default export)

**Regra central:** a UI nunca conhece providers por nome. Ela renderiza o que `GET /providers` devolver: providers com `available: false` aparecem desabilitados; `authMode: 'CREDENTIALS'` renderiza o formulário a partir de `fields`; `authMode: 'OAUTH'` não pede credenciais e a sala nasce `PENDING` (a conexão é a Fase 3).

- [x] **Step 1: Hook de providers**

`src/features/room/hooks/useProviders.ts`:

```typescript
import { useQuery } from '@tanstack/react-query';

import { isApiError } from '@/utils/api';

import roomHttpService from '../http/roomHttpService';

import type { ProviderMetadata } from '../types';

export const providerKeys = {
  all: ['providers'] as const,
};

export function useProviders() {
  return useQuery<ProviderMetadata[]>({
    queryKey: providerKeys.all,
    queryFn: async () => {
      const response = await roomHttpService.listProviders();
      if (isApiError(response)) throw new Error(response.message);
      return response.data;
    },
    staleTime: 1000 * 60 * 60, // metadados mudam raramente
  });
}
```

- [x] **Step 2: ProviderPicker**

`src/features/room/components/ProviderPicker.tsx`:

```typescript
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/base/AppText';

import type { ProviderMetadata } from '../types';

type ProviderPickerProps = {
  providers: ProviderMetadata[];
  selectedId: string | null;
  onSelect: (provider: ProviderMetadata) => void;
};

export const ProviderPicker = ({
  providers,
  selectedId,
  onSelect,
}: ProviderPickerProps) => (
  <View className="gap-3">
    {providers.map(provider => {
      const isSelected = provider.id === selectedId;
      const isDisabled = !provider.available;

      return (
        <Pressable
          key={provider.id}
          disabled={isDisabled}
          onPress={() => onSelect(provider)}
          accessibilityRole="radio"
          accessibilityState={{ selected: isSelected, disabled: isDisabled }}
          accessibilityLabel={provider.displayName}
          className={`rounded-2xl border p-4 ${
            isSelected
              ? 'border-primary-500 bg-primary-50'
              : 'border-typography-100 bg-background-card'
          } ${isDisabled ? 'opacity-40' : 'active:opacity-70'}`}
        >
          <AppText variant="h4" color="default">
            {provider.displayName}
          </AppText>
          <AppText variant="bodySmall" color="muted">
            {isDisabled
              ? 'Em breve'
              : provider.authMode === 'OAUTH'
                ? 'Conexão via login na conta'
                : 'Conexão via credenciais'}
          </AppText>
        </Pressable>
      );
    })}
  </View>
);
```

- [x] **Step 3: ProviderCredentialsForm**

`src/features/room/components/ProviderCredentialsForm.tsx`:

```typescript
import { View } from 'react-native';

import { AppInput } from '@/components/base/AppInput';

import type { ProviderField } from '../types';

type ProviderCredentialsFormProps = {
  fields: ProviderField[];
  values: Record<string, string>;
  onChange: (name: string, value: string) => void;
};

export const ProviderCredentialsForm = ({
  fields,
  values,
  onChange,
}: ProviderCredentialsFormProps) => (
  <View className="gap-3">
    {fields.map(field => (
      <AppInput
        key={field.name}
        label={field.required ? `${field.label} *` : field.label}
        placeholder={field.label}
        value={values[field.name] ?? ''}
        onChangeText={text => onChange(field.name, text)}
        secureTextEntry={field.secret}
        autoCapitalize="none"
      />
    ))}
  </View>
);
```

- [x] **Step 4: CreateRoomScreen**

`src/features/room/screens/CreateRoomScreen.tsx`:

```typescript
import { useMemo, useState } from 'react';

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';

import { AppButton } from '@/components/base/AppButton';
import { AppContainer } from '@/components/base/AppContainer';
import { AppInput } from '@/components/base/AppInput';
import { AppSpacer } from '@/components/base/AppSpacer';
import { AppText } from '@/components/base/AppText';
import { useAppNavigation, useAppToast } from '@/hooks';
import { useRoomStore } from '@/store/room';
import { isApiError } from '@/utils/api';

import { ProviderCredentialsForm } from '../components/ProviderCredentialsForm';
import { ProviderPicker } from '../components/ProviderPicker';
import { useProviders } from '../hooks/useProviders';
import roomHttpService from '../http/roomHttpService';

import type { ProviderMetadata } from '../types';

const CreateRoomScreen = () => {
  const navigation = useAppNavigation();
  const { error: showError, success: showSuccess } = useAppToast();
  const { data: providers, isLoading: isLoadingProviders } = useProviders();
  const loadRooms = useRoomStore(state => state.loadRooms);
  const setActiveRoom = useRoomStore(state => state.setActiveRoom);

  const [name, setName] = useState('');
  const [baseFolderPath, setBaseFolderPath] = useState('');
  const [provider, setProvider] = useState<ProviderMetadata | null>(null);
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const missingRequired = useMemo(() => {
    if (!provider) return true;
    if (name.trim().length < 3) return true;
    if (provider.authMode === 'OAUTH') return false;
    return provider.fields.some(
      field => field.required && !credentials[field.name]?.trim()
    );
  }, [credentials, name, provider]);

  const handleSelectProvider = (selected: ProviderMetadata) => {
    setProvider(selected);
    setCredentials({});
  };

  const handleChangeCredential = (field: string, value: string) =>
    setCredentials(current => ({ ...current, [field]: value }));

  const handleSubmit = async () => {
    if (!provider) return;
    setIsSubmitting(true);
    try {
      const response = await roomHttpService.createRoom({
        name: name.trim(),
        storageProvider: provider.id,
        baseFolderPath: baseFolderPath.trim() || undefined,
        credentials:
          provider.authMode === 'CREDENTIALS' ? credentials : undefined,
      });
      if (isApiError(response)) throw response;

      const room = response.data;
      await loadRooms();
      await setActiveRoom(room.id);

      if (room.connectionStatus === 'PENDING') {
        showSuccess('Sala criada. Conecte o provedor para começar a usar.');
        navigation.navigate('RoomDetail', { roomId: room.id });
        return;
      }

      showSuccess('Sala criada com sucesso!');
      navigation.navigate('RoomDetail', { roomId: room.id });
    } catch (err) {
      showError(isApiError(err) ? err.message : 'Falha ao criar a sala.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppContainer
          flex
          backgroundColor="background-light"
          alignItems="stretch"
          paddingVertical="3xl"
        >
          <AppText variant="h2" color="primary-500" className="mt-8">
            Criar nova sala
          </AppText>
          <AppSpacer size="xs" />
          <AppText variant="body" color="muted">
            Cada sala se conecta a um provedor de armazenamento. Você receberá
            um código de acesso para compartilhar com os membros.
          </AppText>
          <AppSpacer size="2xl" />

          <AppText variant="label" color="muted">
            Informações da sala
          </AppText>
          <AppSpacer size="sm" />
          <AppInput
            label="Nome da sala *"
            placeholder="Ex: Congregação Central"
            value={name}
            onChangeText={setName}
          />
          <AppSpacer size="sm" />
          <AppInput
            label="Pasta base (opcional)"
            placeholder="Ex: /Documentos/Digitalizados"
            value={baseFolderPath}
            onChangeText={setBaseFolderPath}
            autoCapitalize="none"
          />

          <AppSpacer size="lg" />
          <AppText variant="label" color="muted">
            Provedor de armazenamento
          </AppText>
          <AppSpacer size="sm" />
          {isLoadingProviders ? (
            <View className="py-6 items-center">
              <ActivityIndicator />
            </View>
          ) : (
            <ProviderPicker
              providers={providers ?? []}
              selectedId={provider?.id ?? null}
              onSelect={handleSelectProvider}
            />
          )}

          {provider?.authMode === 'CREDENTIALS' && (
            <>
              <AppSpacer size="lg" />
              <AppText variant="label" color="muted">
                Credenciais — {provider.displayName}
              </AppText>
              <AppSpacer size="sm" />
              <ProviderCredentialsForm
                fields={provider.fields}
                values={credentials}
                onChange={handleChangeCredential}
              />
            </>
          )}

          {provider?.authMode === 'OAUTH' && (
            <>
              <AppSpacer size="md" />
              <AppText variant="bodySmall" color="muted">
                Após criar a sala, você fará login na sua conta para autorizar o
                acesso.
              </AppText>
            </>
          )}

          <AppSpacer size="xl" />
          <AppButton
            title="Criar sala"
            fullWidth
            onPress={handleSubmit}
            isLoading={isSubmitting}
            isDisabled={isSubmitting || missingRequired}
            className="rounded-2xl shadow-md"
          />
        </AppContainer>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default CreateRoomScreen;
```

- [x] **Step 5: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros.
Run: `npx eslint src --ext .ts,.tsx`
Expected: sem erros.

- [x] **Step 6: Commit**

```bash
git add src/features/room
git commit -m "feat: criacao de sala com formulario dinamico por provider"
```

---

### Task 7: Detalhe da sala, navegação e remoção da feature tenant

**Files:**

- Create: `src/features/room/screens/RoomDetailScreen.tsx`
- Create: `src/features/room/components/RoomSwitcher.tsx`
- Modify: `src/navigation/types.ts`
- Modify: `src/navigation/RootNavigator.tsx`
- Modify: `src/navigation/AppNavigator.tsx`
- Modify: `src/features/home/components/Header.tsx` (seletor de sala)
- Modify: `src/features/profile/screens/index.tsx` (entrada "Minhas salas")
- Delete: `src/features/tenant/` (pasta inteira: `types/index.ts`, `http/tenantHttpService.ts`, `screens/SetupTenantScreen.tsx`)

**Interfaces:**

- Consumes: tudo das tasks anteriores.
- Produces:
  - `RootStackParamList` ganha `RoomList: undefined`, `CreateRoom: undefined`, `JoinRoom: undefined`, `RoomDetail: { roomId: string }`; perde `SetupTenant`
  - `AppStackParamList` perde `SetupEnvironment`
  - `RoomSwitcher` props: `{ onPress: () => void }` — exibe o nome da sala ativa

**Gate de navegação novo:** autenticado **sem nenhuma sala** → stack de salas (`RoomList` como tela inicial). Autenticado **com sala ativa** → app normal. O antigo gate `SetupTenant` (master sem tenant) desaparece junto com `setupSkipped`.

- [x] **Step 1: Tipos de navegação**

Em `src/navigation/types.ts`:

```typescript
export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  App: NavigatorScreenParams<AppStackParamList>;
  RoomList: undefined;
  CreateRoom: undefined;
  JoinRoom: undefined;
  RoomDetail: { roomId: string };
};
```

E em `AppStackParamList`, remover `SetupEnvironment: undefined;`.

- [x] **Step 2: RoomDetailScreen**

`src/features/room/screens/RoomDetailScreen.tsx`:

```typescript
import { useMemo } from 'react';

import { Share, View } from 'react-native';

import { useRoute } from '@react-navigation/native';

import { AppButton } from '@/components/base/AppButton';
import { AppContainer } from '@/components/base/AppContainer';
import { AppSpacer } from '@/components/base/AppSpacer';
import { AppText } from '@/components/base/AppText';
import { useAppNavigation } from '@/hooks';
import { useRoomStore } from '@/store/room';

import type { RootScreenProps } from '@/navigation/types';

const CONNECTION_LABEL = {
  CONNECTED: 'Conectada',
  PENDING: 'Aguardando conexão com o provedor',
  DISCONNECTED: 'Desconectada — reconecte o provedor',
} as const;

const RoomDetailScreen = () => {
  const navigation = useAppNavigation();
  const route = useRoute<RootScreenProps<'RoomDetail'>['route']>();
  const { roomId } = route.params;

  const rooms = useRoomStore(state => state.rooms);
  const setActiveRoom = useRoomStore(state => state.setActiveRoom);
  const room = useMemo(() => rooms.find(r => r.id === roomId), [roomId, rooms]);

  const handleShareCode = async () => {
    if (!room?.accessCode) return;
    await Share.share({
      message: `Código de acesso da sala ${room.name}: ${room.accessCode}`,
      title: 'Código de acesso',
    });
  };

  const handleUseRoom = async () => {
    if (!room) return;
    await setActiveRoom(room.id);
    navigation.navigate('App', {
      screen: 'AppTabs',
      params: { screen: 'Home' },
    });
  };

  if (!room) {
    return (
      <AppContainer flex backgroundColor="background-light" justifyContent="center">
        <AppText variant="body" color="muted" align="center">
          Sala não encontrada.
        </AppText>
      </AppContainer>
    );
  }

  return (
    <AppContainer flex backgroundColor="background-light" alignItems="stretch">
      <AppText variant="h2" color="primary-500" className="mt-8">
        {room.name}
      </AppText>
      <AppSpacer size="xs" />
      <AppText variant="body" color="muted">
        {room.storageProvider} · {room.role === 'MASTER' ? 'Você é master' : 'Você é membro'}
      </AppText>

      <AppSpacer size="lg" />
      <View className="rounded-2xl border border-typography-100 bg-background-card p-4">
        <AppText variant="label" color="muted">
          Status da conexão
        </AppText>
        <AppSpacer size="xs" />
        <AppText variant="body" color="default">
          {CONNECTION_LABEL[room.connectionStatus]}
        </AppText>
      </View>

      {room.role === 'MASTER' && room.accessCode && (
        <>
          <AppSpacer size="md" />
          <View className="rounded-2xl border border-typography-100 bg-background-card p-4">
            <AppText variant="label" color="muted">
              Código de acesso
            </AppText>
            <AppSpacer size="xs" />
            <AppText variant="h3" color="primary-500" bold>
              {room.accessCode}
            </AppText>
            <AppSpacer size="sm" />
            <AppButton
              title="Compartilhar código"
              variant="outline"
              fullWidth
              onPress={handleShareCode}
              className="rounded-2xl"
            />
          </View>
        </>
      )}

      <AppSpacer size="xl" />
      <AppButton
        title="Usar esta sala"
        fullWidth
        onPress={handleUseRoom}
        className="rounded-2xl shadow-md"
      />
    </AppContainer>
  );
};

export default RoomDetailScreen;
```

- [x] **Step 3: RoomSwitcher**

`src/features/room/components/RoomSwitcher.tsx`:

```typescript
import { Pressable, View } from 'react-native';

import { ChevronDown } from 'lucide-react-native';

import { AppText } from '@/components/base/AppText';
import { colors } from '@/theme';
import { useActiveRoom } from '@/store/room';

type RoomSwitcherProps = {
  onPress: () => void;
};

export const RoomSwitcher = ({ onPress }: RoomSwitcherProps) => {
  const activeRoom = useActiveRoom();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Trocar de sala"
      className="flex-row items-center gap-1 active:opacity-60"
    >
      <View className="max-w-[70%]">
        <AppText variant="bodySmall" color="muted" numberOfLines={1}>
          {activeRoom?.name ?? 'Nenhuma sala'}
        </AppText>
      </View>
      <ChevronDown size={16} color={colors.typography[500]} />
    </Pressable>
  );
};
```

- [x] **Step 4: Header da Home com o switcher**

Em `src/features/home/components/Header.tsx`, dentro do primeiro `AppContainer` interno (o que exibe "Bem-vindo de volta" + nome), adicionar o switcher abaixo do nome:

```typescript
        <RoomSwitcher onPress={onSwitchRoom} />
```

Adicionar a prop no `HeaderProps`:

```typescript
type HeaderProps = {
  userName: string;
  searchText: string;
  onSearchChange: (text: string) => void;
  onSwitchRoom: () => void;
};
```

E na `HomeScreen`, passar `onSwitchRoom={() => navigation.navigate('RoomList')}`.

- [x] **Step 5: RootNavigator**

`src/navigation/RootNavigator.tsx` (substituir):

```typescript
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

import CreateRoomScreen from '@/features/room/screens/CreateRoomScreen';
import JoinRoomScreen from '@/features/room/screens/JoinRoomScreen';
import RoomDetailScreen from '@/features/room/screens/RoomDetailScreen';
import RoomListScreen from '@/features/room/screens/RoomListScreen';
import { useAuth } from '@/hooks';
import { useAppStore } from '@/store/app';
import { useRoomStore } from '@/store/room';

import AppTabNavigator from './AppNavigator';
import AuthStackNavigator from './AuthNavigator';

import type { RootStackParamList } from './types';

const Stack = createStackNavigator<RootStackParamList>();

const RootNavigator = () => {
  const { isAuthenticated } = useAuth();
  const { isAppReady } = useAppStore();
  const activeRoomId = useRoomStore(state => state.activeRoomId);

  if (!isAppReady) return null;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Auth" component={AuthStackNavigator} />
        ) : (
          <>
            {activeRoomId && (
              <Stack.Screen name="App" component={AppTabNavigator} />
            )}
            <Stack.Screen name="RoomList" component={RoomListScreen} />
            <Stack.Screen name="JoinRoom" component={JoinRoomScreen} />
            <Stack.Screen name="CreateRoom" component={CreateRoomScreen} />
            <Stack.Screen name="RoomDetail" component={RoomDetailScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;
```

Sem sala ativa, `App` não é registrada e `RoomList` vira a tela inicial do stack — é o gate. Com sala ativa, `App` é a primeira e as telas de sala continuam acessíveis por navegação.

- [x] **Step 6: AppNavigator e Profile**

Em `src/navigation/AppNavigator.tsx`: remover a `AppStack.Screen name="SetupEnvironment"` e o import de `SetupTenantScreen`.

Em `src/features/profile/screens/index.tsx`: trocar a ação "Configurar ambiente" (`handleConfigureEnvironment`, que navegava para `SetupEnvironment`) por navegação para as salas:

```typescript
const handleOpenRooms = () => navigation.navigate('RoomList');
```

Atualizar o item de menu correspondente (label "Minhas salas") e remover imports que ficarem sem uso (`BottomTabNavigationProp`, `AppStackParamList`, `useNavigation`, se aplicável).

- [x] **Step 7: Deletar a feature tenant**

```bash
rm -rf src/features/tenant
```

Run: `grep -rn "features/tenant\|tenantHttpService\|SetupTenant" src/`
Expected: zero resultados.

- [x] **Step 8: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros.
Run: `npx eslint src --ext .ts,.tsx`
Expected: sem erros.

- [x] **Step 9: Commit**

```bash
git add -A src
git commit -m "feat: navegacao por salas e remocao da feature tenant"
```

---

### Task 8: Verificação de ponta a ponta no app real

**Files:** nenhum (verificação).

**Interfaces:**

- Consumes: tudo.
- Produces: evidência de que o app cobre o backend da Fase 1.

- [ ] **Step 1: Subir o backend limpo**

```bash
cd ../digitalizador-backend
docker compose down -v && docker compose up -d
./mvnw spring-boot:run
```

Criar a conta habilitada (substituir `<internalKey>` pelo valor de `app.internal.key` em `application.yml`):

```bash
curl -X POST http://localhost:8080/internal/setup \
  -H "Content-Type: application/json" \
  -d '{"phone":"+5543999999999","name":"Master Teste","password":"senha123","internalKey":"<internalKey>"}'
```

- [ ] **Step 2: Rodar o app**

```bash
cd ../digitalizador-app
npm start
```

Conferir que `app.json` → `extra.apiUrl` aponta para o IP da máquina que roda o backend (hoje `http://192.168.3.8:8080`) e que o device está na mesma rede.

- [ ] **Step 3: Roteiro de verificação (executar na ordem, confirmando cada item)**

1. Login com `+5543999999999` / `senha123` → entra e cai na tela **Minhas salas** (sem salas, sem crash).
2. A tela mostra o botão **Criar nova sala** (conta tem `canCreateRooms: true`).
3. **Criar nova sala** → a lista de providers vem do backend: SharePoint habilitado, Google Drive visível e desabilitado ("Em breve").
4. Selecionar SharePoint → o formulário renderiza exatamente os 5 campos vindos de `GET /providers` (Client ID, Tenant ID, Secret Key mascarado, Site ID opcional, Drive ID).
5. Preencher com as credenciais reais do `application.yml` e criar → sala criada, `RoomDetail` mostra "Conectada" e o código de acesso.
6. "Usar esta sala" → Home carrega; aba **Pastas** lista as pastas reais do SharePoint.
7. Digitalizar e enviar um documento → upload conclui; documento aparece na Home e na busca.
8. No **Perfil** → "Minhas salas" abre a lista com a sala marcada como "Ativa".
9. Fazer logout, registrar um segundo usuário usando o código de acesso da sala → entra já com a sala; **Perfil** não mostra código de acesso (é MEMBER).
10. Com o usuário MEMBER, tentar criar pasta na aba Pastas → erro tratado com a mensagem do backend ("Apenas o master da sala pode executar esta operação."), sem crash.
11. Voltar ao master, criar uma segunda sala SharePoint (mesmas credenciais, outro nome) → trocar de sala pelo switcher no Header → a lista de documentos muda e **não** mostra os documentos da outra sala (cache limpo).
12. Matar e reabrir o app → volta autenticado, na mesma sala ativa.

- [ ] **Step 4: Registrar o resultado**

Anotar no PR/commit quais itens passaram. Qualquer item que falhar vira correção antes de fechar a fase — não marcar a task como concluída com item pendente.

- [ ] **Step 5: Commit final**

```bash
git add -A
git commit -m "chore: fase 2 verificada de ponta a ponta contra o backend de salas"
```

---

## Self-Review (executado)

- **Cobertura da spec (Fase 2)**: `roomStore` + `activeRoomId` persistido ✔ (T2), interceptor `X-Room-Id` ✔ (T2), queryKeys por sala ✔ (T4), `RoomListScreen` ✔ (T5), `JoinRoomScreen` ✔ (T5), `CreateRoomScreen` com wizard e form dinâmico ✔ (T6), `RoomDetailScreen` com status e accessCode ✔ (T7), seletor de sala no Header ✔ (T7), `features/tenant` removida ✔ (T7), `AppBootstrap`/appStore carregam salas no boot ✔ (T3). O deep link OAuth e o botão "Conectar Google" ficam na Fase 3 (spec).
- **Placeholders**: nenhum TBD; todo passo de código traz o código.
- **Consistência de tipos**: `Room.accessCode` é `string | null` e é tratado como nulo em `RoomDetail`/`Profile`; `useActiveRoom()` exportado em `@/store/room` e reexportado em `@/hooks`; `RootStackParamList` inclui as 4 rotas usadas por `RoomListScreen`/`CreateRoomScreen`; `folderKeys`/`infiniteDocumentKeys` viraram funções que recebem `roomId` e todos os chamadores foram atualizados na T4.
- **Dependência de ordem**: a T5 usa rotas declaradas na T7 — sinalizado explicitamente no Step 3 da T5 (aplicar o Step 1 da T7 antes da verificação).
