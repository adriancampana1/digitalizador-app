# Design

Sistema visual extraído do código existente (`src/theme/tokens/*`, `src/components/base/*`, `tailwind.config.js`). Fonte da verdade é o código; este arquivo descreve o que já está lá para que novas telas não divirjam.

## Visual Theme

Claro, sempre. Nenhum dark mode implementado e nenhum planejado: a tela é usada em escritório de secretaria sob luz de teto, ao lado de papel branco. `darkMode: 'class'` existe no Tailwind mas nenhuma classe `dark:` está em uso.

A superfície é cinza neutro (`#F5F5F5`) com cartões brancos elevados por borda de 1px e sombra mínima. Não há glassmorphism, gradiente nem textura em lugar nenhum do app.

**Estratégia de cor: Restrained.** Neutros dominam a superfície; `primary-500` (azul institucional) carrega identidade em títulos, ícones e ação primária; `tertiary-500` (laranja) fica abaixo de 10% da tela, reservado a links de destaque. Estados usam `success` / `warning` / `error` apenas em ícone + rótulo, nunca como fundo de bloco grande.

## Color Palette

Tokens em `src/theme/tokens/colors.ts`, expostos ao NativeWind como CSS vars. Nunca hardcode hex em componente: use classe (`text-primary-500`) ou `colors.*` importado de `@/theme` (necessário para props de ícone `lucide-react-native`, que recebem cor, não className).

| Papel                                  | Token              | Hex       |
| -------------------------------------- | ------------------ | --------- |
| Primária                               | `primary-500`      | `#003D5C` |
| Primária tint (chip de ícone, seleção) | `primary-50`       | `#e6f0f5` |
| Secundária                             | `secondary-500`    | `#004B73` |
| Acento (links de destaque)             | `tertiary-500`     | `#D97706` |
| Texto principal                        | `typography-800`   | `#1F2937` |
| Texto secundário                       | `typography-500`   | `#6B7280` |
| Ícone inativo / meta                   | `typography-400`   | `#9ca3af` |
| Borda de cartão e divisor              | `typography-100`   | `#f3f4f6` |
| Fundo de página                        | `background-light` | `#F5F5F5` |
| Fundo de cartão / modal                | `background-card`  | `#FFFFFF` |
| Positivo                               | `success-600`      | `#16a34a` |
| Alerta                                 | `warning-600`      | `#d97706` |
| Erro                                   | `error-500`        | `#ef4444` |

`accent` (roxo `#7C5CDB`) existe no token mas não é usado em nenhuma tela. Não introduza.

## Typography

Família única: **Lexend Deca**, carregada em `useFonts`. Pesos disponíveis: 300 / 400 / 500 / 600 / 700.

Toda tipografia passa por `AppText`. Não use `<Text>` do React Native diretamente exceto quando precisar de `letterSpacing` (ex.: badge de provedor em `DocumentCard`).

| Variante    | Tamanho | Peso    | Uso                                               |
| ----------- | ------- | ------- | ------------------------------------------------- |
| `h2`        | 30      | bold    | Título de tela                                    |
| `h3`        | 24      | bold    | Nome do usuário no header, valores de destaque    |
| `h4`        | 20      | bold    | Título de bloco / item forte                      |
| `body`      | 16      | regular | Texto corrido, descrição de tela                  |
| `bodySmall` | 14      | regular | Título de card (com `bold`), texto de lista       |
| `label`     | 14      | regular | Rótulo de seção de formulário, em `color="muted"` |
| `caption`   | 12      | regular | Metadados, contagens, timestamps                  |

Contraste entre passos ≥1.25. Hierarquia dentro de um card é feita por **peso** (`bodySmall bold` vs `caption muted`), não por tamanho grande.

## Spacing & Radius

Escala t-shirt, não a escala numérica do Tailwind. `p-4` continua sendo 16px (escala nativa), mas `p-lg` é 16px via token — ambos aparecem no código. Prefira tokens em containers e a escala nativa dentro de cards, seguindo o que já existe.

Spacing: `2xs` 2 · `xs` 4 · `sm` 8 · `md` 12 · `lg` 16 · `xl` 20 · `2xl` 24 · `3xl` 32 · `4xl` 40 · `5xl` 48.

**Radius sobrescreve o padrão do Tailwind** (`src/theme/tokens/radius.ts`):

| Classe         | Valor real |
| -------------- | ---------- |
| `rounded-xs`   | 4          |
| `rounded-sm`   | 8          |
| `rounded-md`   | 12         |
| `rounded-lg`   | 16         |
| `rounded-xl`   | 24         |
| `rounded-2xl`  | 32         |
| `rounded-full` | 9999       |

Cartão de conteúdo: `rounded-2xl`. Chip de ícone: `rounded-md`/`rounded-lg`. Menu dropdown: `rounded-md`. Badge: `rounded-xs`.

## Components

### Base (`src/components/base/`)

- **`AppContainer`** — wrapper de tela/seção. Props `flex`, `backgroundColor`, `alignItems`, `spacing`, `paddingHorizontal` (default `2xl`), `paddingVertical` (default `lg`), `variant="safeAreaView"`. O `spacing` vira `gap-*`; passe `spacing="none"` quando controlar espaço com `AppSpacer`.
- **`AppText`** — ver tabela acima. Aceita atalho semântico (`default`/`muted`/`link`/`success`/`error`/`warning`) ou escala (`primary-500`, `typography-400`).
- **`AppButton`** — altura `h-14` (56px, mesma do `AppInput`), `rounded-lg`, texto 16px. `className` é concatenado por último, então quem precisa de um botão menor dentro de cartão sobrescreve a altura (`RoomCard` usa `h-12 rounded-xl`). Props `variant` (`solid`/`outline`/`link`), `action`, `isLoading`, `loadingText`, `isDisabled`, `leftIcon`/`rightIcon` (componente, não elemento), `fullWidth`.
- **`AppInput`** — altura `h-14`, `rounded-lg`, borda `typography-300`. Props `label`, `isRequired`, `error`, `helperText`, `secureTextEntry`, `leftIcon`. **Use `isRequired` em vez de escrever `*` no label.**
- **`AppSpacer`** — espaço vertical por token.
- **`AppCard`** — wrapper Gluestack, variantes `elevated`/`outline`/`filled`/`ghost`.

### Padrões recorrentes

**Cartão de conteúdo** (`FolderCard`, blocos de detalhe):

```
bg-background-card rounded-2xl border border-typography-100 p-4
```

Pressable ganha `active:opacity-70` ou `style={({pressed}) => ({opacity: pressed ? 0.7 : 1})}`.

**Chip de ícone**: quadrado `w-9 h-9 rounded-md bg-primary-50 items-center justify-center`, ícone `lucide-react-native` `size={18} color={colors.primary[500]}`.

**Badge**: `px-2 py-0.5 rounded-xs`, texto 10px semibold uppercase `letterSpacing: 0.5`, fundo tint + texto na cor forte da mesma família.

**Estado selecionado**: `border-primary-500 bg-primary-50` substituindo `border-typography-100 bg-background-card`. Nunca por sombra ou por barra lateral.

**Estado desabilitado**: `opacity-40` e sem feedback de press.

**Menu contextual**: `Modal transparent animationType="fade"` + overlay `bg-black/10` + dropdown posicionado por `measureInWindow`, `rounded-md`, `min-w-[200px]`, sombra elevada.

**Cartão com linhas**: quando várias informações do mesmo assunto se acumulam, use um cartão só com `overflow-hidden` e linhas de `px-4 py-3.5` separadas por `border-t border-typography-100`, em vez de empilhar cartões. Vale para `ProviderPicker`, o bloco de estado do `RoomDetailScreen` e as linhas do perfil.

**Ação secundária dentro de cartão**: nunca `AppButton` (tem `h-16` e é a ação primária ancorada do rodapé). Duas formas, ambas com alvo de ~44pt:

- Par lado a lado (copiar / compartilhar): `Pressable flex-1 flex-row items-center justify-center gap-2 rounded-xl py-3`, ícone lucide `size={15}`, texto `bodySmall font-medium`. A ação neutra usa `border-typography-100 bg-background-light`; a de destaque, `border-primary-100 bg-primary-50` com texto e ícone em `primary-500`. Implementação de referência: `components/shared/AccessCodeCard.tsx`.
- Linha isolada: `Pressable` ocupando uma linha do cartão, mesmo `px-4 py-3.5` das demais, ícone 15px + rótulo `bodySmall font-medium`.

Ícones: **`lucide-react-native`** para tudo novo. `@expo/vector-icons/Feather` aparece em código legado (`DocumentCard`) — não propague.

## Layout

- Telas de stack: `AppContainer flex backgroundColor="background-light" alignItems="stretch"`, título `h2 color="primary-500"`, descrição `body color="muted"`, conteúdo.
- Formulários longos: `KeyboardAvoidingView` (`padding` no iOS, `height` no Android) + `ScrollView` com `contentContainerStyle={{ flexGrow: 1 }}` e `keyboardShouldPersistTaps="handled"`.
- Listas: `FlatList` com `ItemSeparatorComponent` de altura fixa, `RefreshControl`, `ListEmptyComponent` textual, `showsVerticalScrollIndicator={false}`.
- Ação primária ancorada no fim do fluxo, `fullWidth`.

## Motion

Praticamente ausente e é assim de propósito. Só `animationType="fade"` de `Modal` e feedback de opacidade em press. Não introduza animação de layout, spring, nem bounce.

## Banidos neste projeto

- Barra lateral colorida (`border-l-4`) como acento de card ou alerta.
- Gradiente, inclusive `background-clip: text`.
- Dark mode e classes `dark:`.
- Grade de cards idênticos ícone + título + texto.
- Modal para fluxo que cabe numa tela de stack.
- Hex literal em componente.
- Emoji e ponto de exclamação em copy de UI.
