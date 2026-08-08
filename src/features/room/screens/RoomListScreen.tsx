import { useCallback, useEffect, useRef, useState } from 'react';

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
import { useConnectProvider } from '../hooks/useConnectProvider';
import { useEnterRoom } from '../hooks/useEnterRoom';
import { useProviderLabel } from '../hooks/useProviderLabel';
import { needsProviderConnection } from '../utils';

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
  const providerLabel = useProviderLabel();
  const enterRoom = useEnterRoom();

  // Qual card está esperando o consentimento. `useConnectProvider` expõe um
  // booleano só, que não distingue as linhas da lista.
  const [connectingRoomId, setConnectingRoomId] = useState<string | null>(null);

  // `connect` é recriado a cada render do hook. Guardado num ref, `handleConnect`
  // e `renderItem` ficam estáveis e a FlatList não remonta os cards a cada
  // toque.
  const { connect } = useConnectProvider();
  const connectRef = useRef(connect);
  useEffect(() => {
    connectRef.current = connect;
  });

  const isFirstLoad = isLoading && rooms.length === 0;

  const openDetail = useCallback(
    (roomId: string) => navigation.navigate('RoomDetail', { roomId }),
    [navigation]
  );

  // Sala sem provedor conectado não é destino: entrar nela quebra toda chamada
  // de storage. O toque leva ao detalhe, onde conectar e o código de acesso
  // moram.
  const handlePress = useCallback(
    (room: Room) => {
      if (needsProviderConnection(room)) {
        openDetail(room.id);
        return;
      }
      enterRoom(room.id);
    },
    [enterRoom, openDetail]
  );

  const handleConnect = useCallback(
    async (roomId: string) => {
      setConnectingRoomId(roomId);
      try {
        await connectRef.current(roomId);
      } finally {
        setConnectingRoomId(null);
      }
    },
    [connectRef]
  );

  const renderItem = useCallback(
    ({ item }: { item: Room }) => (
      <RoomCard
        room={item}
        providerLabel={providerLabel(item.storageProvider)}
        isActive={item.id === activeRoomId}
        onPress={() => handlePress(item)}
        onOpenDetail={() => openDetail(item.id)}
        onConnect={
          item.authMode === 'OAUTH' ? () => handleConnect(item.id) : undefined
        }
        isConnecting={connectingRoomId === item.id}
      />
    ),
    [
      activeRoomId,
      connectingRoomId,
      handleConnect,
      handlePress,
      openDetail,
      providerLabel,
    ]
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
