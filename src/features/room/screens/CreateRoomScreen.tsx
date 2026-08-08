import { useMemo, useState } from 'react';

import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { Info, RefreshCw } from 'lucide-react-native';

import { AppButton } from '@/components/base/AppButton';
import { AppContainer } from '@/components/base/AppContainer';
import { AppInput } from '@/components/base/AppInput';
import { AppSpacer } from '@/components/base/AppSpacer';
import { AppText } from '@/components/base/AppText';
import { useAppNavigation, useAppToast } from '@/hooks';
import { useRoomStore } from '@/store/room';
import { colors } from '@/theme';
import { isApiError } from '@/utils/api';

import { ProviderCredentialsForm } from '../components/ProviderCredentialsForm';
import { ProviderPicker } from '../components/ProviderPicker';
import { ProviderPickerSkeleton } from '../components/ProviderPickerSkeleton';
import { RoomScreenHeader } from '../components/RoomScreenHeader';
import { useProviders } from '../hooks/useProviders';
import roomHttpService from '../http/roomHttpService';

import type { ProviderMetadata } from '../types';

const MIN_NAME_LENGTH = 3;

const SectionLabel = ({ text }: { text: string }) => (
  <AppText
    variant="label"
    color="muted"
    bold
    className="tracking-widest uppercase"
  >
    {text}
  </AppText>
);

const CreateRoomScreen = () => {
  const navigation = useAppNavigation();
  const { error: showError, success: showSuccess } = useAppToast();
  const {
    data: providers,
    isLoading: isLoadingProviders,
    isError: hasProvidersError,
    refetch: refetchProviders,
  } = useProviders();
  const loadRooms = useRoomStore(state => state.loadRooms);
  const setActiveRoom = useRoomStore(state => state.setActiveRoom);

  const [name, setName] = useState('');
  const [baseFolderPath, setBaseFolderPath] = useState('');
  const [provider, setProvider] = useState<ProviderMetadata | null>(null);
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trimmedName = name.trim();

  // Só acusa nome curto depois que o usuário digitou algo — campo vazio não é erro.
  const nameError =
    trimmedName.length > 0 && trimmedName.length < MIN_NAME_LENGTH
      ? `Use pelo menos ${MIN_NAME_LENGTH} caracteres.`
      : undefined;

  const missingRequired = useMemo(() => {
    if (!provider) return true;
    if (trimmedName.length < MIN_NAME_LENGTH) return true;
    if (provider.authMode === 'OAUTH') return false;
    return provider.fields.some(
      field => field.required && !credentials[field.name]?.trim()
    );
  }, [credentials, provider, trimmedName]);

  const handleSelectProvider = (selected: ProviderMetadata) => {
    setProvider(selected);
    setCredentials({});
  };

  const handleChangeCredential = (field: string, value: string) =>
    setCredentials(current => ({ ...current, [field]: value }));

  const handleSubmit = async () => {
    if (!provider || missingRequired || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await roomHttpService.createRoom({
        name: trimmedName,
        storageProvider: provider.id,
        baseFolderPath: baseFolderPath.trim() || undefined,
        credentials:
          provider.authMode === 'CREDENTIALS' ? credentials : undefined,
      });
      if (isApiError(response)) throw response;

      const room = response.data;
      await loadRooms();

      // Sala que ainda não conectou o provedor não vira a sala ativa: ela
      // falharia em toda chamada de storage. Vira ativa quando o OAuth
      // concluir, pelo `loadRooms` de `useConnectProvider`.
      if (room.connectionStatus === 'CONNECTED') {
        await setActiveRoom(room.id);
      }

      showSuccess(
        'Sala criada',
        room.connectionStatus === 'PENDING'
          ? 'Conecte o provedor para começar a usar.'
          : `${room.name} já está pronta para uso.`
      );

      navigation.navigate('RoomDetail', { roomId: room.id });
    } catch (err) {
      showError(
        'Não foi possível criar a sala',
        isApiError(err) ? err.message : 'Tente novamente em instantes.'
      );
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
        className="bg-background-light"
      >
        <AppContainer
          variant="safeAreaView"
          flex
          backgroundColor="background-light"
          alignItems="stretch"
          spacing="none"
        >
          <RoomScreenHeader
            title="Criar nova sala"
            description="Você receberá um código de acesso para compartilhar com os membros."
          />

          <AppSpacer size="xl" />

          <SectionLabel text="Informações da sala" />
          <AppSpacer size="md" />

          <AppInput
            label="Nome da sala"
            isRequired
            placeholder="Ex: Congregação Central"
            value={name}
            onChangeText={setName}
            error={nameError}
          />
          <AppSpacer size="md" />
          <AppInput
            label="Pasta base"
            placeholder="Ex: /Documentos/Digitalizados"
            helperText="Deixe em branco para usar a raiz do provedor."
            value={baseFolderPath}
            onChangeText={setBaseFolderPath}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <AppSpacer size="xl" />

          <SectionLabel text="Provedor de armazenamento" />
          <AppSpacer size="md" />

          {isLoadingProviders ? (
            <ProviderPickerSkeleton />
          ) : hasProvidersError ? (
            <View className="rounded-2xl border border-typography-100 bg-background-card p-4 gap-3">
              <AppText variant="bodySmall" color="default">
                Não foi possível carregar os provedores.
              </AppText>
              <AppButton
                title="Tentar de novo"
                leftIcon={RefreshCw}
                variant="outline"
                fullWidth
                onPress={() => refetchProviders()}
                className="rounded-2xl"
              />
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
              <AppSpacer size="xl" />
              <SectionLabel text={`Credenciais · ${provider.displayName}`} />
              <AppSpacer size="md" />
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
              <View className="flex-row items-start gap-3 rounded-2xl border border-typography-100 bg-background-card p-4">
                <Info size={18} color={colors.typography[500]} />
                <AppText
                  variant="caption"
                  color="typography-600"
                  className="flex-1"
                >
                  A sala nasce aguardando conexão. Depois de criá-la, você fará
                  login na conta {provider.displayName} para autorizar o acesso.
                </AppText>
              </View>
            </>
          )}

          <AppSpacer size="xl" />

          <AppButton
            title="Criar sala"
            fullWidth
            onPress={handleSubmit}
            isLoading={isSubmitting}
            loadingText="Criando..."
            isDisabled={isSubmitting || missingRequired}
            className="rounded-2xl shadow-md"
          />

          <AppSpacer size="lg" />
        </AppContainer>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default CreateRoomScreen;
