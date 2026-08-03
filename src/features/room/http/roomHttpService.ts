import type { ApiError, ApiResponse } from '@/api';
import { apiClient } from '@/api';

import type { CreateRoomPayload, ProviderMetadata, Room } from '../types';

interface RoomHttpServicePropsType {
  listMyRooms: () => Promise<ApiResponse<Room[]> | ApiError>;
  createRoom: (
    payload: CreateRoomPayload
  ) => Promise<ApiResponse<Room> | ApiError>;
  joinRoom: (accessCode: string) => Promise<ApiResponse<Room> | ApiError>;
  getRoom: (roomId: string) => Promise<ApiResponse<Room> | ApiError>;
  updateCredentials: (
    roomId: string,
    credentials: Record<string, string>
  ) => Promise<void>;
  listProviders: () => Promise<ApiResponse<ProviderMetadata[]> | ApiError>;
  getOAuthUrl: (
    roomId: string
  ) => Promise<ApiResponse<{ authorizationUrl: string }> | ApiError>;
}

class RoomHttpService implements RoomHttpServicePropsType {
  async listMyRooms(): Promise<ApiResponse<Room[]> | ApiError> {
    return apiClient.get('/rooms');
  }

  async createRoom(
    payload: CreateRoomPayload
  ): Promise<ApiResponse<Room> | ApiError> {
    return apiClient.post('/rooms', payload);
  }

  async joinRoom(accessCode: string): Promise<ApiResponse<Room> | ApiError> {
    return apiClient.post('/rooms/join', { accessCode });
  }

  async getRoom(roomId: string): Promise<ApiResponse<Room> | ApiError> {
    return apiClient.get(`/rooms/${roomId}`);
  }

  async updateCredentials(
    roomId: string,
    credentials: Record<string, string>
  ): Promise<void> {
    await apiClient.put(`/rooms/${roomId}/credentials`, { credentials });
  }

  async listProviders(): Promise<ApiResponse<ProviderMetadata[]> | ApiError> {
    return apiClient.get('/providers');
  }

  async getOAuthUrl(
    roomId: string
  ): Promise<ApiResponse<{ authorizationUrl: string }> | ApiError> {
    return apiClient.get(`/rooms/${roomId}/storage/oauth/url`);
  }
}

export default new RoomHttpService();
