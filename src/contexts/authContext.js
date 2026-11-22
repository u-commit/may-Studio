import { createContext } from 'react';

export const SESSION_KEY = 'may-studio-session';
export const AUTH_EXPIRED_EVENT = 'may-studio:auth-expired';
export const AuthContext = createContext(null);
