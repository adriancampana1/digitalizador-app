# Product

## Register

product

## Users

Secretaria e administrativo da congregação. Uso diário, fluente, repetitivo: a mesma pessoa digitaliza dezenas de documentos por semana e já conhece o app de cor. Contexto físico: mesa de escritório, luz de teto, meio da tarde, celular na mão entre pilhas de papel físico.

O trabalho a ser feito: tirar papel da mesa e colocá-lo, nomeado e na pasta certa, dentro do provedor de armazenamento da congregação (SharePoint hoje; Google Drive e OneDrive depois). Depois, encontrar de novo esse documento quando alguém pedir.

A Fase 2 introduz **salas**: uma pessoa pode pertencer a várias congregações/instituições, cada uma com seu próprio provedor e suas próprias pastas. O papel (`MASTER` / `MEMBER`) é por sala, não por usuário.

## Product Purpose

Substituir o fluxo "escanear no multifuncional, salvar no desktop, arrastar pro OneDrive, renomear" por uma captura só no celular. Sucesso é o documento chegar no provedor certo, na pasta certa, sem o usuário pensar em qual sala está.

O corolário: **a sala ativa nunca pode ser ambígua**. Documento subir na congregação errada é o pior erro possível do produto — pior que uma falha de upload, porque é silencioso.

## Brand Personality

Institucional, operacional, discreto. Voz de sistema interno de secretaria: frases curtas em português, nomeando a coisa real ("Código de acesso", "Pasta base", "Aguardando conexão") em vez de metáfora ou marketing. Nenhuma exclamação, nenhum emoji, nenhuma celebração de microtarefa.

Emocionalmente o alvo é **confiança sem cerimônia**: o usuário fluente não deve ser parabenizado nem explicado, deve ser respondido rápido.

## Anti-references

- **SaaS colorido de onboarding**: gradientes, ilustrações vazias, "Welcome aboard!", cards de feature idênticos.
- **Dark mode de ferramenta dev**: este app é usado sob luz de escritório por quem também olha papel branco. Claro por decisão, não por default.
- **Wizard multi-passo**: usuário diário não quer 4 telas para criar uma sala. Formulário único e rolável.
- **Grade de cards iguais**: escolher provedor não é um catálogo de produtos.
- **Modal como primeira ideia**: o app já tem modais demais (menus, confirmações). Fluxos de sala são telas do stack.

## Design Principles

1. **A sala ativa é sempre visível.** Onde o usuário puder agir sobre documentos, ele deve conseguir ler em que sala está sem tocar em nada.
2. **Hierarquia por peso e escala, não por cor.** A paleta é azul institucional com laranja raro; cor é reservada para estado (conectada / pendente / erro) e para a ação primária.
3. **Estado antes de decoração.** Cada sala carrega status de conexão e papel. Isso aparece como texto legível com ícone de apoio, nunca só por cor.
4. **A UI não conhece provedores por nome.** O que `GET /providers` devolver é o que a tela renderiza, incluindo campos de credencial. Nenhuma string `'sharepoint'` em componente.
5. **Densidade para fluente.** Sem texto de apoio redundante, sem repetir o título da tela na descrição, sem passo intermediário que existe só para tranquilizar.

## Accessibility & Inclusion

Nenhum requisito formal declarado. Padrão aplicado:

- Contraste WCAG AA (4.5:1) para texto; `typography-500` sobre `background-card` e `background-light` já passa.
- Estado nunca comunicado só por cor — sempre cor + ícone + rótulo textual.
- `accessibilityRole` / `accessibilityLabel` / `accessibilityState` em todo elemento tocável não textual.
- Alvo de toque mínimo 44pt, via `hitSlop` quando o visual for menor.
