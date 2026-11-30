import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '@/src/types';
import { storageService } from '@/src/services/storageService';

interface AuthContextData {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function bootstrapAuth() {
      try {
        await storageService.initializeSeedData();
        const storedUser = await storageService.getSession();
        if (storedUser) {
          setUser(storedUser);
        }
      } catch (error) {
        console.error('Falha ao restaurar sessão do usuário:', error);
      } finally {
        setIsLoading(false);
      }
    }

    bootstrapAuth();
  }, []);

  async function signIn(email: string, password: string): Promise<void> {
    const authenticatedUser = await storageService.authenticateUser(email, password);
    await storageService.saveSession(authenticatedUser);
    setUser(authenticatedUser);
  }

  async function signUp(name: string, email: string, password: string): Promise<void> {
    const createdUser = await storageService.registerUser(name, email, password);
    await storageService.saveSession(createdUser);
    setUser(createdUser);
  }

  async function signOut(): Promise<void> {
    await storageService.clearSession();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextData {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider.');
  }
  return context;
}
