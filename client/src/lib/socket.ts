import { io, Socket } from 'socket.io-client';

const API_ORIGIN =
  import.meta.env.VITE_API_ORIGIN ||
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' && import.meta.env.PROD
    ? window.location.origin
    : 'http://localhost:5001');

export const socket: Socket = io(API_ORIGIN, {
  withCredentials: true,
  autoConnect: false,
});

export const connectSocket = (): void => {
  if (typeof window === 'undefined') return;
  if (!socket.connected) {
    socket.connect();
  }
};

export const disconnectSocket = (): void => {
  if (typeof window === 'undefined') return;
  if (socket.connected) {
    socket.disconnect();
  }
};

export const reconnectSocket = (): void => {
  if (typeof window === 'undefined') return;
  socket.disconnect();
  socket.connect();
};
