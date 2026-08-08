import { useEffect, useMemo, useState } from 'react';

import { Pressable, ScrollView, View } from 'react-native';

import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  LogOut,
} from 'lucide-react-native';

import { AppContainer } from '@/components/base/AppContainer';
import { AppText } from '@/components/base/AppText';
import { AccessCodeCard } from '@/components/shared/AccessCodeCard';
import { env } from '@/configs/env';
import { useActiveRoom, useAppNavigation, useAppToast, useAuth } from '@/hooks';
import { colors } from '@/theme';
import { formatPhone } from '@/utils';

import { LogoutModal } from '../components/LogoutModal';
import { getUserInitials } from '../utils';

const FALLBACK_USER_NAME = 'Usuário';

const ProfileScreen = () => {
  const navigation = useAppNavigation();
  const tabBarHeight = useBottomTabBarHeight();
  const { user, logout } = useAuth();
  const { error } = useAppToast();
  const activeRoom = useActiveRoom();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [accessCode, setAccessCode] = useState<string | null>(null);

  const userName = user?.name?.trim() || FALLBACK_USER_NAME;
  const phone = useMemo(() => formatPhone(user?.phone), [user?.phone]);
  const userInitials = useMemo(() => getUserInitials(userName), [userName]);
  const isMaster = activeRoom?.role === 'MASTER';
  const bottomSpacingClass = tabBarHeight > 72 ? 'pb-28' : 'pb-24';

  useEffect(() => {
    setAccessCode(activeRoom?.accessCode ?? null);
  }, [activeRoom]);

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate('App', {
      screen: 'AppTabs',
      params: { screen: 'Home' },
    });
  };

  const handleLogoutConfirm = async () => {
    try {
      setIsLoggingOut(true);
      await Promise.resolve(logout());
    } catch {
      error('Falha ao sair', 'Não foi possível encerrar a sessão.');
    } finally {
      setIsLoggingOut(false);
      setLogoutModalVisible(false);
    }
  };

  return (
    <AppContainer
      flex
      backgroundColor="background-light"
      paddingHorizontal="none"
      paddingVertical="none"
    >
      <AppContainer
        variant="safeAreaView"
        backgroundColor="background-card"
        paddingHorizontal="none"
        paddingVertical="none"
        spacing="none"
        className="bg-primary-500 pb-8 w-full"
      >
        <View className="px-6 pt-4 pb-6">
          <Pressable
            onPress={handleBack}
            className="w-9 h-9 rounded-full bg-white/15 items-center justify-center"
            hitSlop={8}
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <ArrowLeft size={18} color={colors.white} />
          </Pressable>
        </View>

        <View className="w-full items-center px-6">
          <View className="w-[72px] h-[72px] rounded-2xl bg-white/15 items-center justify-center">
            <AppText variant="h3" color="inverted" bold>
              {userInitials}
            </AppText>
          </View>

          <AppText
            variant="h4"
            color="inverted"
            align="center"
            className="mt-4"
            numberOfLines={1}
          >
            {userName}
          </AppText>

          <AppText
            variant="bodySmall"
            color="inverted"
            align="center"
            className="mt-1 opacity-60"
          >
            {phone}
          </AppText>

          <View className="flex-row gap-2 mt-3">
            <View className="rounded-full bg-white/15 px-3 py-1">
              <AppText variant="caption" color="inverted">
                {activeRoom
                  ? isMaster
                    ? 'Master da sala'
                    : 'Membro da sala'
                  : 'Sem sala ativa'}
              </AppText>
            </View>
            <View className="rounded-full bg-success-500/25 px-3 py-1">
              <AppText variant="caption" className="text-success-300">
                Conta ativa
              </AppText>
            </View>
          </View>
        </View>
      </AppContainer>

      <ScrollView showsVerticalScrollIndicator={false} className="w-full">
        <View className={`px-6 pt-6 gap-4 ${bottomSpacingClass}`}>
          <View className="rounded-2xl border border-typography-100 bg-background-card overflow-hidden">
            <Pressable
              onPress={() => navigation.navigate('RoomList')}
              className="flex-row items-center gap-3 px-4 py-4 active:opacity-70"
              accessibilityRole="button"
              accessibilityLabel="Minhas salas"
            >
              <View className="w-10 h-10 rounded-xl bg-primary-50 items-center justify-center">
                <Building2 size={18} color={colors.primary[500]} />
              </View>
              <View className="flex-1 gap-0.5">
                <AppText variant="bodySmall" bold color="default">
                  Minhas salas
                </AppText>
                <AppText variant="caption" color="muted" numberOfLines={1}>
                  {activeRoom
                    ? `Ativa: ${activeRoom.name}`
                    : 'Entre em uma sala para começar'}
                </AppText>
              </View>
              <ChevronRight size={16} color={colors.typography[300]} />
            </Pressable>
          </View>

          {isMaster && accessCode && (
            <AccessCodeCard code={accessCode} roomName={activeRoom?.name} />
          )}

          <View className="rounded-2xl border border-error-100 bg-error-50/40 overflow-hidden">
            <Pressable
              onPress={() => setLogoutModalVisible(true)}
              disabled={isLoggingOut}
              className={`flex-row items-center gap-3 px-4 py-4 ${isLoggingOut ? 'opacity-60' : 'active:opacity-70'}`}
              accessibilityRole="button"
              accessibilityLabel="Sair da conta"
            >
              <View className="w-10 h-10 rounded-xl bg-error-50 items-center justify-center">
                <LogOut size={18} color={colors.error[500]} />
              </View>
              <AppText variant="bodySmall" bold color="error">
                {isLoggingOut ? 'Saindo...' : 'Sair da conta'}
              </AppText>
            </Pressable>
          </View>

          <View className="items-center pt-4">
            <AppText variant="caption" color="muted" align="center">
              Versão {env.appVersion}
            </AppText>
          </View>
        </View>
      </ScrollView>

      <LogoutModal
        visible={logoutModalVisible}
        isLoading={isLoggingOut}
        onConfirm={handleLogoutConfirm}
        onClose={() => setLogoutModalVisible(false)}
      />
    </AppContainer>
  );
};

export default ProfileScreen;
