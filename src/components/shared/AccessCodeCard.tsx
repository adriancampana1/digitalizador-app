import { Pressable, Share, View } from 'react-native';

import * as Clipboard from 'expo-clipboard';
import { Copy, Share2 } from 'lucide-react-native';

import { AppText } from '@/components/base/AppText';
import { useAppToast } from '@/hooks';
import { colors } from '@/theme';

type AccessCodeCardProps = {
  code: string;
  /** Nome da sala. Usado só na mensagem de compartilhamento, que é lida fora do app. */
  roomName?: string;
};

/**
 * Bloco do código de acesso do master.
 *
 * Vive em `shared` porque aparece igual no perfil e no detalhe da sala. Antes
 * eram duas cópias do mesmo conteúdo com padding, tamanho de código e botões
 * diferentes — a de perfil é a que virou padrão aqui.
 */
export const AccessCodeCard = ({ code, roomName }: AccessCodeCardProps) => {
  const { success } = useAppToast();

  const handleCopy = async () => {
    await Clipboard.setStringAsync(code);
    success('Código copiado');
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: roomName
          ? `Código de acesso da sala ${roomName}: ${code}`
          : `Código de acesso: ${code}`,
        title: 'Código de acesso',
      });
    } catch {
      // usuário fechou a folha de compartilhamento
    }
  };

  return (
    <View className="rounded-2xl border border-typography-100 bg-background-card px-5 py-5 gap-4">
      <View className="gap-1">
        <AppText
          variant="label"
          color="muted"
          bold
          className="tracking-widest uppercase"
        >
          Código de acesso
        </AppText>
        <AppText variant="caption" color="muted">
          Quem tiver este código entra na sala como membro.
        </AppText>
      </View>

      <View className="gap-3">
        <View className="rounded-xl border border-primary-100 bg-primary-50 items-center py-4">
          <AppText
            variant="h3"
            color="primary-500"
            bold
            className="tracking-widest"
          >
            {code}
          </AppText>
        </View>

        <View className="flex-row gap-2">
          <Pressable
            onPress={handleCopy}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-typography-100 bg-background-light py-3 active:opacity-70"
            accessibilityRole="button"
            accessibilityLabel="Copiar código"
          >
            <Copy size={15} color={colors.typography[600]} />
            <AppText
              variant="bodySmall"
              color="default"
              className="font-medium"
            >
              Copiar
            </AppText>
          </Pressable>

          <Pressable
            onPress={handleShare}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-primary-100 bg-primary-50 py-3 active:opacity-70"
            accessibilityRole="button"
            accessibilityLabel="Compartilhar código"
          >
            <Share2 size={15} color={colors.primary[500]} />
            <AppText
              variant="bodySmall"
              color="primary-500"
              className="font-medium"
            >
              Compartilhar
            </AppText>
          </Pressable>
        </View>
      </View>
    </View>
  );
};
