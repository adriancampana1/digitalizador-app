/* eslint-disable react-native/no-inline-styles */
import { useEffect, useRef, useState } from 'react';

import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  type TextInput,
  View,
} from 'react-native';

import { ScrollView } from 'react-native-gesture-handler';

import { AppButton } from '@/components/base/AppButton';
import { AppContainer } from '@/components/base/AppContainer';
import { AppInput } from '@/components/base/AppInput';
import { AppSpacer } from '@/components/base/AppSpacer';
import { AppText } from '@/components/base/AppText';
import { ArrowRightIcon, EyeIcon, EyeOffIcon } from '@/components/ui/icon';
import { useAppNavigation, useAppToast, useAuth, usePhoneMask } from '@/hooks';
import { isApiError } from '@/utils/api';

import { AuthHero } from '../components/AuthHero';
import { AuthSheet } from '../components/AuthSheet';

const MIN_ACCESS_CODE_LENGTH = 4;

const RegisterScreen = () => {
  const { register, isLoading } = useAuth();
  const { error: showError } = useAppToast();

  const { value: maskedPhone, rawValue: phone, applyMask } = usePhoneMask();
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const phoneRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  const navigation = useAppNavigation();

  const canContinue = accessCode.trim().length >= MIN_ACCESS_CODE_LENGTH;

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (step === 2) {
          setStep(1);
          return true;
        }
        return false;
      }
    );
    return () => subscription.remove();
  }, [step]);

  const handleRegister = async () => {
    try {
      await register(phone, name, password, accessCode);
    } catch (err) {
      if (isApiError(err)) {
        showError(err.message);
      } else {
        showError('Erro ao registrar usuário. Por favor, tente novamente.');
      }
    }
  };

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
      return;
    }
    navigation.goBack();
  };

  const handleNavigateToLogin = () => {
    navigation.goBack();
  };

  return (
    <View className="flex-1 bg-primary-500">
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerClassName="flex-grow"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 1 ? (
            <AuthHero
              title="Criar conta"
              subtitle="Use o código da sua congregação para começar."
              onBack={handleBack}
              backLabel="Voltar para o login"
              stepIndex={1}
              stepCount={2}
            />
          ) : (
            <AuthHero
              title="Seus dados"
              subtitle="Falta pouco: nome, telefone e uma senha."
              onBack={handleBack}
              backLabel="Voltar para o código de acesso"
              stepIndex={2}
              stepCount={2}
            />
          )}

          <AuthSheet>
            {step === 1 ? (
              <>
                <AppText variant="h4">Código de acesso</AppText>
                <AppSpacer size="xs" />
                <AppText variant="bodySmall" color="muted">
                  Peça o código a quem administra a sala da sua congregação.
                </AppText>
                <AppSpacer size="xl" />

                <AppInput
                  placeholder="CCB-4X7K"
                  value={accessCode}
                  onChangeText={text => setAccessCode(text.toUpperCase())}
                  keyboardType="default"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={() => canContinue && setStep(2)}
                  inputClassName="bg-typography-50 h-16"
                  style={{
                    fontSize: 20,
                    fontWeight: '600',
                    letterSpacing: 3,
                    textAlign: 'center',
                  }}
                />

                <View className="flex-1" />
                <AppSpacer size="xl" />

                <AppButton
                  title="Continuar"
                  fullWidth
                  onPress={() => setStep(2)}
                  rightIcon={ArrowRightIcon}
                  isDisabled={!canContinue}
                  className="rounded-2xl shadow-md"
                />

                <AppContainer
                  alignItems="center"
                  justifyContent="center"
                  direction="row"
                  wrap
                  paddingHorizontal="none"
                  paddingVertical="none"
                  backgroundColor="transparent"
                  spacing="xs"
                  className="pt-lg"
                >
                  <AppText variant="bodySmall" className="text-typography-500">
                    Já possui uma conta?
                  </AppText>
                  <Pressable
                    onPress={handleNavigateToLogin}
                    accessibilityRole="button"
                    accessibilityLabel="Voltar para o login"
                    hitSlop={8}
                  >
                    <AppText variant="button" className="text-primary-500">
                      Entrar
                    </AppText>
                  </Pressable>
                </AppContainer>
              </>
            ) : (
              <>
                <AppContainer
                  paddingHorizontal="none"
                  paddingVertical="none"
                  backgroundColor="transparent"
                  direction="col"
                  spacing="md"
                  alignItems="stretch"
                >
                  <AppInput
                    label="Nome"
                    placeholder="Digite seu nome"
                    value={name}
                    onChangeText={setName}
                    keyboardType="default"
                    autoComplete="name"
                    textContentType="name"
                    returnKeyType="next"
                    onSubmitEditing={() => phoneRef.current?.focus()}
                    inputClassName="bg-typography-50"
                  />
                  <AppInput
                    ref={phoneRef}
                    label="Telefone"
                    placeholder="(99) 99999-9999"
                    value={maskedPhone}
                    onChangeText={applyMask}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                    textContentType="telephoneNumber"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    inputClassName="bg-typography-50"
                  />
                  <AppInput
                    ref={passwordRef}
                    label="Senha"
                    placeholder="••••••••"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoComplete="new-password"
                    textContentType="newPassword"
                    returnKeyType="done"
                    onSubmitEditing={handleRegister}
                    rightIcon={showPassword ? EyeOffIcon : EyeIcon}
                    onRightIconPress={() => setShowPassword(!showPassword)}
                    rightIconLabel={
                      showPassword ? 'Ocultar senha' : 'Mostrar senha'
                    }
                    inputClassName="bg-typography-50"
                  />
                </AppContainer>

                <View className="flex-1" />
                <AppSpacer size="xl" />

                <AppButton
                  title="Criar conta"
                  fullWidth
                  onPress={handleRegister}
                  rightIcon={ArrowRightIcon}
                  isLoading={isLoading}
                  isDisabled={isLoading}
                  loadingText="Criando conta…"
                  className="rounded-2xl shadow-md"
                />

                <AppContainer
                  alignItems="center"
                  justifyContent="center"
                  direction="row"
                  wrap
                  paddingHorizontal="none"
                  paddingVertical="none"
                  backgroundColor="transparent"
                  spacing="xs"
                  className="pt-lg"
                >
                  <AppText variant="bodySmall" className="text-typography-500">
                    {`Código ${accessCode} ·`}
                  </AppText>
                  <Pressable
                    onPress={() => setStep(1)}
                    accessibilityRole="button"
                    accessibilityLabel="Trocar código de acesso"
                    hitSlop={8}
                  >
                    <AppText variant="button" className="text-primary-500">
                      Trocar
                    </AppText>
                  </Pressable>
                </AppContainer>
              </>
            )}
          </AuthSheet>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default RegisterScreen;
