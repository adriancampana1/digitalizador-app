import { useEffect, useMemo } from 'react';

import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Pressable,
  View,
} from 'react-native';

import {
  File,
  FileText,
  Image as ImageIcon,
  Trash2,
  TriangleAlert,
} from 'lucide-react-native';

import { AppButton } from '@/components/base/AppButton';
import { AppText } from '@/components/base/AppText';
import { colors } from '@/theme';

import { formatFileSize, getProviderConfig } from '../utils/document';

import type { DocumentResponse } from '../types';

type Props = {
  /**
   * Documento a excluir. Continua preenchido enquanto a folha sai de cena — a
   * animação de saída precisa de conteúdo para desenhar. Quem controla é
   * `visible`.
   */
  document: DocumentResponse | null;
  visible: boolean;
  isDeleting: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

/**
 * Confirmação de exclusão de documento.
 *
 * Folha inferior no mesmo formato de `CreateFolderModal` — mesma animação, mesmo
 * puxador, mesmo bloco de ícone e título — porque exclusão não é um fluxo
 * estranho, é a mesma gramática de confirmação do app com a carga invertida.
 *
 * O cartão de linhas responde as duas perguntas que o usuário faz antes de
 * confirmar: *qual arquivo é este* e *até onde a exclusão chega*.
 */
export const DeleteDocumentSheet = ({
  document,
  visible,
  isDeleting,
  onConfirm,
  onClose,
}: Props) => {
  const windowHeight = useMemo(() => Dimensions.get('window').height, []);
  const slideAnim = useMemo(
    () => new Animated.Value(windowHeight),
    [windowHeight]
  );

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: visible ? 0 : windowHeight,
      duration: visible ? 300 : 220,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [visible, slideAnim, windowHeight]);

  const handleDismiss = () => {
    if (isDeleting) return;
    onClose();
  };

  const providerLabel = document
    ? getProviderConfig(document.storageProvider).label
    : '';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleDismiss}
    >
      <Pressable
        className="flex-1 justify-end bg-black/40"
        onPress={handleDismiss}
      >
        <Animated.View
          className="bg-background-card rounded-t-3xl overflow-hidden"
          style={{ transform: [{ translateY: slideAnim }] }}
        >
          <Pressable>
            <View className="items-center pt-3 pb-2">
              <View className="w-9 h-1 rounded-full bg-typography-200" />
            </View>

            <View className="px-6 pt-2 pb-10 gap-6">
              <View className="flex-row items-start gap-[14px]">
                <View className="w-11 h-11 rounded-[14px] bg-error-50 items-center justify-center mt-0.5">
                  <Trash2 size={20} color={colors.error[500]} />
                </View>
                <View className="flex-1 gap-1">
                  <AppText variant="h4" color="default">
                    Excluir documento
                  </AppText>
                  <AppText variant="caption" color="muted" className="mt-0.5">
                    A exclusão é imediata e não pode ser desfeita.
                  </AppText>
                </View>
              </View>

              <View className="rounded-2xl border border-typography-100 overflow-hidden">
                <View className="flex-row items-center gap-3 px-4 py-3.5">
                  <View className="w-9 h-9 rounded-md bg-primary-50 items-center justify-center">
                    {renderFileIcon(document?.fileMetadata?.mimeType)}
                  </View>
                  <View className="flex-1 gap-0.5">
                    <AppText variant="bodySmall" bold numberOfLines={2}>
                      {document?.title ?? ''}
                    </AppText>
                    <AppText variant="caption" color="muted">
                      {buildMetaLine(document)}
                    </AppText>
                  </View>
                </View>

                <View className="flex-row items-start gap-3 px-4 py-3.5 border-t border-typography-100 bg-background-light">
                  <View className="mt-0.5">
                    <TriangleAlert size={15} color={colors.error[500]} />
                  </View>
                  <AppText
                    variant="caption"
                    color="default"
                    className="flex-1 leading-5"
                  >
                    O arquivo sai também do {providerLabel}, sem passar pela
                    lixeira.
                  </AppText>
                </View>
              </View>

              <View className="gap-1">
                <AppButton
                  title="Excluir permanentemente"
                  action="negative"
                  fullWidth
                  isLoading={isDeleting}
                  loadingText="Excluindo"
                  isDisabled={isDeleting}
                  onPress={onConfirm}
                  className="rounded-2xl"
                />
                <Pressable
                  onPress={handleDismiss}
                  disabled={isDeleting}
                  accessibilityRole="button"
                  accessibilityLabel="Cancelar exclusão"
                  className={`items-center py-4 ${isDeleting ? 'opacity-40' : 'active:opacity-60'}`}
                >
                  <AppText variant="bodySmall" bold color="muted">
                    Cancelar
                  </AppText>
                </Pressable>
              </View>
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
};

function renderFileIcon(mimeType?: string) {
  const props = { size: 18, color: colors.primary[500] };
  if (mimeType?.includes('pdf')) return <FileText {...props} />;
  if (mimeType?.startsWith('image/')) return <ImageIcon {...props} />;
  return <File {...props} />;
}

/** Extensão · tamanho · pasta. Cada parte só entra se existir. */
function buildMetaLine(document: DocumentResponse | null): string {
  if (!document) return '';

  const parts: string[] = [];

  const extension = document.fileMetadata?.originalFileName
    ?.split('.')
    .slice(1)
    .pop();
  if (extension) parts.push(extension.toUpperCase());

  const size = document.fileMetadata?.fileSize;
  if (size) parts.push(formatFileSize(size));

  const folder = document.folderPath?.replace(/^\/+/, '');
  parts.push(folder ? folder : 'Raiz');

  return parts.join(' · ');
}
