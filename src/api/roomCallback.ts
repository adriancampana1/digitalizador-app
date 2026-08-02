type RoomChangeCallback = () => void;

let roomChangeCallback: RoomChangeCallback | null = null;

export function registerRoomChangeCallback(cb: RoomChangeCallback): void {
  roomChangeCallback = cb;
}

export function triggerRoomChange(): void {
  if (roomChangeCallback) {
    roomChangeCallback();
  }
}
