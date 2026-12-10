import { io } from 'socket.io-client';
import { getApiBase, readToken } from './api';

function resolveSocketUrl() {
  const apiBase = getApiBase().trim();
  if (apiBase && /^https?:\/\//i.test(apiBase)) {
    try {
      return new URL(apiBase).origin;
    } catch {
      return apiBase.replace(/\/api(\/v\d+)?\/?$/, '');
    }
  }
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return 'https://rentserveapk.onrender.com';
}

let socketInstance = null;
let currentToken = null;

export function getSocket({ connectIfMissing = true } = {}) {
  const token = readToken() || null;

  if (socketInstance && currentToken !== token) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  if (!socketInstance && connectIfMissing) {
    currentToken = token;
    socketInstance = io(resolveSocketUrl(), {
      auth: token ? { token } : {},
      transports: ['websocket', 'polling'],
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1500,
    });
  }

  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    currentToken = null;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('nuk-auth-change', () => {
    const token = readToken();
    if (!token) {
      disconnectSocket();
    } else if (socketInstance && currentToken !== token) {
      socketInstance.disconnect();
      socketInstance = null;
      getSocket({ connectIfMissing: true });
    }
  });
}
