import { useState } from 'react';

import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { AppButton } from '@/components/base/AppButton';
import { AppContainer } from '@/components/base/AppContainer';
import { AppInput } from '@/components/base/AppInput';
import { AppSpacer } from '@/components/base/AppSpacer';
import { useAppNavigation } from '@/hooks';

import { RoomScreenHeader } from '../components/RoomScreenHeader';
import { useJoinRoom } from '../hooks/useJoinRoom';

const JoinRoomScreen = () => {
  const navigation = useAppNavigation();
  const { join, isLoading } = useJoinRoom();
  const [accessCode, setAccessCode] = useState('');

  const isSubmittable = accessCode.trim().length > 0 && !isLoading;

  const handleJoin = async () => {
    if (!isSubmittable) return;

    const room = await join(accessCode);
    if (!room) return;

    navigation.navigate('App', {
      screen: 'AppTabs',
      params: { screen: 'Home' },
    });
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
            title="Entrar em uma sala"
            description="Informe o código que o master da sala compartilhou com você."
          />

          <AppSpacer size="xl" />

          <AppInput
            label="Código de acesso"
            isRequired
            placeholder="Ex: AB12-CD34"
            value={accessCode}
            onChangeText={setAccessCode}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="go"
            onSubmitEditing={handleJoin}
          />

          <AppSpacer size="xl" />

          <AppButton
            title="Entrar na sala"
            fullWidth
            onPress={handleJoin}
            isLoading={isLoading}
            loadingText="Entrando..."
            isDisabled={!isSubmittable}
            className="rounded-2xl shadow-md"
          />
        </AppContainer>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default JoinRoomScreen;
