/* eslint-disable react-native/no-inline-styles */
import { useRef, useState } from 'react';

import {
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

const LoginScreen = () => {
  const { login, isLoading } = useAuth();
  const { error: showError } = useAppToast();
  const { value: maskedPhone, rawValue: phone, applyMask } = usePhoneMask();

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const passwordRef = useRef<TextInput>(null);

  const navigation = useAppNavigation();

  const handleNavigateToRegister = () => {
    navigation.navigate('Auth', {
      screen: 'Register',
    });
  };

  const handleLogin = async () => {
    try {
      await login(phone, password);
    } catch (err) {
      if (isApiError(err)) {
        showError(err.message);
      } else {
        showError('Erro ao fazer login. Por favor, tente novamente.');
      }
    }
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
          <AuthHero
            showLogo
            title="Digitalizador"
            subtitle="Entre para digitalizar e consultar os documentos da congregação."
          />

          <AuthSheet>
            <AppContainer
              paddingHorizontal="none"
              paddingVertical="none"
              backgroundColor="transparent"
              direction="col"
              spacing="md"
              alignItems="stretch"
            >
              <AppInput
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
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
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
              title="Entrar"
              fullWidth
              onPress={handleLogin}
              rightIcon={ArrowRightIcon}
              className="rounded-2xl shadow-md"
              isDisabled={isLoading}
              isLoading={isLoading}
              loadingText="Entrando…"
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
                Não tem uma conta?
              </AppText>
              <Pressable
                onPress={handleNavigateToRegister}
                accessibilityRole="button"
                accessibilityLabel="Criar uma conta"
                hitSlop={8}
              >
                <AppText variant="button" className="text-primary-500">
                  Cadastre-se
                </AppText>
              </Pressable>
            </AppContainer>
          </AuthSheet>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default LoginScreen;
