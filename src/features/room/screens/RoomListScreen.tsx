import { useCallback } from 'react';

import { FlatList, RefreshControl, View } from 'react-native';

import { Inbox, LogIn, Plus } from 'lucide-react-native';

import { AppButton } from '@/components/base/AppButton';
import { AppContainer } from '@/components/base/AppContainer';
import { AppSpacer } from '@/components/base/AppSpacer';
import { AppText } from '@/components/base/AppText';
import { useAppNavigation, useAuth } from '@/hooks';
import { useRoomStore } from '@/store/room';
import { colors } from '@/theme';

import { RoomCard } from '../components/RoomCard';
import { RoomCardSkeleton } from '../components/RoomCardSkeleton';
import { RoomScreenHeader } from '../components/RoomScreenHeader';
import { useProviderLabel } from '../hooks/useProviderLabel';

import type { Room } from '../types';

const renderSeparator = () => <AppSpacer size="sm" />;

type EmptyStateProps = {
  canCreateRooms: boolean;
};

const RoomListEmptyState = ({ canCreateRooms }: EmptyStateProps) => (
  <View className="flex-1 items-center justify-center gap-sm py-16">
    <View className="w-16 h-16 rounded-2xl bg-background-section items-center justify-center mb-xs">
      <Inbox size={28} color={colors.typography[400]} strokeWidth={1.5} />
    </View>

    <AppText variant="h5" color="default" align="center">
      Nenhuma sala ainda
    </AppText>

    <AppText variant="body" color="muted" align="center" className="max-w-xs">
      Uma sala liga o app ao armazenamento de uma congregação.{' '}
      {canCreateRooms
        ? 'Use o código que o master compartilhou com você, ou crie a sua.'
        : 'Peça o código de acesso ao master da sala para entrar.'}
    </AppText>
  </View>
);

const RoomListScreen = () => {
  const navigation = useAppNavigation();
  const canCreateRooms = useAuth(state => state.user?.canCreateRooms ?? false);
  const rooms = useRoomStore(state => state.rooms);
  const activeRoomId = useRoomStore(state => state.activeRoomId);
  const isLoading = useRoomStore(state => state.isLoading);
  const loadRooms = useRoomStore(state => state.loadRooms);
  const setActiveRoom = useRoomStore(state => state.setActiveRoom);
  const providerLabel = useProviderLabel();

  const isFirstLoad = isLoading && rooms.length === 0;

  const handleSelect = useCallback(
    async (room: Room) => {
      await setActiveRoom(room.id);
      navigation.navigate('App', {
        screen: 'AppTabs',
        params: { screen: 'Home' },
      });
    },
    [navigation, setActiveRoom]
  );

  const renderItem = useCallback(
    ({ item }: { item: Room }) => (
      <RoomCard
        room={item}
        providerLabel={providerLabel(item.storageProvider)}
        isActive={item.id === activeRoomId}
        onPress={() => handleSelect(item)}
      />
    ),
    [activeRoomId, handleSelect, providerLabel]
  );

  return (
    <AppContainer
      variant="safeAreaView"
      flex
      backgroundColor="background-light"
      alignItems="stretch"
      spacing="none"
    >
      <RoomScreenHeader title="Minhas salas" />
      <AppSpacer size="lg" />

      {isFirstLoad ? (
        <View className="gap-sm">
          <RoomCardSkeleton />
          <RoomCardSkeleton />
          <RoomCardSkeleton />
        </View>
      ) : (
        <FlatList
          data={rooms}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          ItemSeparatorComponent={renderSeparator}
          contentContainerStyle={{ flexGrow: 1 }}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={loadRooms} />
          }
          ListEmptyComponent={
            <RoomListEmptyState canCreateRooms={canCreateRooms} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      <AppSpacer size="lg" />

      <AppButton
        title="Entrar com código"
        leftIcon={LogIn}
        variant="outline"
        fullWidth
        onPress={() => navigation.navigate('JoinRoom')}
        className="rounded-2xl"
      />

      {canCreateRooms && (
        <>
          <AppSpacer size="sm" />
          <AppButton
            title="Criar nova sala"
            leftIcon={Plus}
            fullWidth
            onPress={() => navigation.navigate('CreateRoom')}
            className="rounded-2xl shadow-md"
          />
        </>
      )}
    </AppContainer>
  );
};

export default RoomListScreen;
