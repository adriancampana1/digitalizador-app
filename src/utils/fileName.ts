/* eslint-disable no-control-regex */

/** Caracteres reservados em FAT32/exFAT (cartao SD) e caracteres de controle. */
const RESERVED_CHARS = /[\u0000-\u001F<>:"|?*]/g;

/** Separadores de caminho: transformam o nome em um caminho relativo. */
const PATH_SEPARATORS = /[\\/]+/g;

/**
 * Sanitiza um texto vindo do usuario (ou de um header do servidor) para uso como
 * nome de arquivo no dispositivo.
 *
 * `new File(Paths.cache, nome)` trata o nome como caminho relativo: uma "/" faz o
 * expo-file-system apontar para um subdiretorio que nao existe e `create()` falha
 * com "no such file or directory". Datas em pt-BR ("Ata 29/08/2026") caem nesse caso.
 *
 * @param name     Nome bruto, possivelmente com separadores de caminho.
 * @param fallback Nome usado quando nada sobra depois da limpeza.
 */
export function sanitizeFileName(name: string, fallback = 'documento'): string {
  const cleaned = name
    .replace(PATH_SEPARATORS, '-')
    .replace(RESERVED_CHARS, '')
    .replace(/\s+/g, ' ')
    .trim()
    // Nome iniciado por ponto vira arquivo oculto e some do seletor de arquivos.
    .replace(/^\.+/, '')
    .trim();

  if (cleaned.length === 0) return fallback;

  return cleaned.slice(0, 120).trim();
}
