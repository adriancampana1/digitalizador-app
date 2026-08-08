import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

import CreateRoomScreen from '@/features/room/screens/CreateRoomScreen';
import JoinRoomScreen from '@/features/room/screens/JoinRoomScreen';
import RoomDetailScreen from '@/features/room/screens/RoomDetailScreen';
import RoomListScreen from '@/features/room/screens/RoomListScreen';
import { useAuth } from '@/hooks';
import { useAppStore } from '@/store/app';
import { useRoomStore } from '@/store/room';

import AppTabNavigator from './AppNavigator';
import AuthStackNavigator from './AuthNavigator';

import type { RootStackParamList } from './types';

const Stack = createStackNavigator<RootStackParamList>();

const RootNavigator = () => {
  const { isAuthenticated } = useAuth();
  const { isAppReady } = useAppStore();
  const activeRoomId = useRoomStore(state => state.activeRoomId);

  if (!isAppReady) return null;

  // O gate de sala é a tela inicial, não a ausência da rota: `App` fica sempre
  // registrada para que criar/entrar numa sala possa navegar para ela sem
  // corrida com o re-render do navigator. `initialRouteName` só é lido quando o
  // conjunto de telas monta — login e boot, exatamente os momentos do gate.
  const initialRouteName = !isAuthenticated
    ? 'Auth'
    : activeRoomId
      ? 'App'
      : 'RoomList';

  return (
    <NavigationContainer>
      {/*
        `detachInactiveScreens={false}`: o `navigation.reset` de `useEnterRoom`
        remove rotas enquanto o react-native-screens ainda está no meio da
        transação de fragmento. A remoção fica pela metade e sobra um `Screen`
        vazio de tela cheia anexado no topo do container, que engole todos os
        toques sem lançar erro. Mantendo as telas anexadas, não há transação de
        detach para ficar pela metade.
      */}
      <Stack.Navigator
        initialRouteName={initialRouteName}
        detachInactiveScreens={false}
        screenOptions={{ headerShown: false }}
      >
        {!isAuthenticated ? (
          <Stack.Screen name="Auth" component={AuthStackNavigator} />
        ) : (
          <>
            <Stack.Screen name="App" component={AppTabNavigator} />
            <Stack.Screen name="RoomList" component={RoomListScreen} />
            <Stack.Screen name="JoinRoom" component={JoinRoomScreen} />
            <Stack.Screen name="CreateRoom" component={CreateRoomScreen} />
            <Stack.Screen name="RoomDetail" component={RoomDetailScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;
