import { useState } from 'react';

import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { useAppToast } from '@/hooks';
import { useRoomStore } from '@/store/room';
import { isApiError } from '@/utils/api';

import roomHttpService from '../http/roomHttpService';

/**
 * Abre o consentimento OAuth do provedor da sala no navegador e espera o
 * retorno pelo deep link. O backend é quem grava as credenciais; aqui só
 * recarregamos as salas para a UI refletir o novo status de conexão.
 */
export function useConnectProvider() {
  const [isConnecting, setIsConnecting] = useState(false);
  const loadRooms = useRoomStore(state => state.loadRooms);
  const { error: showError, success: showSuccess } = useAppToast();

  const connect = async (roomId: string): Promise<void> => {
    setIsConnecting(true);
    try {
      const response = await roomHttpService.getOAuthUrl(roomId);
      if (isApiError(response)) throw response;

      const returnUrl = Linking.createURL('oauth/done');
      const result = await WebBrowser.openAuthSessionAsync(
        response.data.authorizationUrl,
        returnUrl
      );

      // O deep link nem sempre chega: no Android o sistema pode encerrar a
      // Custom Tab (app recriado em background) ou o usuário pode voltar pelo
      // botão do sistema depois de já ter dado o consentimento. Nesses casos o
      // backend gravou as credenciais e só a UI ficou para trás, então
      // recarregamos as salas e deixamos o status da sala falar por si — sem
      // toast, porque não dá para afirmar que conectou.
      if (result.type !== 'success') {
        await loadRooms();
        return;
      }

      const { queryParams } = Linking.parse(result.url);
      if (queryParams?.status === 'error') {
        showError('Não foi possível conectar a conta. Tente novamente.');
        return;
      }

      await loadRooms();
      showSuccess('Conta conectada');
    } catch (err) {
      showError(
        isApiError(err) ? err.message : 'Falha ao conectar o provedor.'
      );
    } finally {
      setIsConnecting(false);
    }
  };

  return { connect, isConnecting };
}
