export { apiClient } from './client';
export {
  clearAuthToken,
  setAuthToken,
  getActiveRoomId,
  setActiveRoomIdStorage,
  clearActiveRoomId,
} from './interceptors';
export { isApiError, createApiError, AUTH_TOKEN_KEY } from './types';

export type { ApiError, ApiResponse } from './types';
