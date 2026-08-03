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

      // Fechar o navegador é uma decisão do usuário, não um erro: sai calado.
      if (result.type !== 'success') return;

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
