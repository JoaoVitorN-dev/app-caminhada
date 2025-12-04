import { AuthRepository } from '../repositories/AuthRepository';
import { SecureStorage } from '../storage/secureStorage';

export const AuthService = {
  async login(email: string, password: string) {
    try {
      const { user, token } = await AuthRepository.login(email, password);

      await SecureStorage.saveToken(token);

      return { user, token };
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        throw new Error('Usuário não encontrado');
      } else if (error.code === 'auth/wrong-password') {
        throw new Error('Senha incorreta');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Email inválido');
      } else if (error.code === 'auth/user-disabled') {
        throw new Error('Usuário desabilitado');
      } else if (error.code === 'auth/invalid-credential') {
        throw new Error('Credenciais inválidas');
      }
      throw new Error('Erro ao fazer login: ' + error.message);
    }
  },

  async register(email: string, password: string) {
    try {
      const { user, token } = await AuthRepository.register(email, password);

      await SecureStorage.saveToken(token);

      return { user, token };
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        throw new Error('Este email já está em uso');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Email inválido');
      } else if (error.code === 'auth/weak-password') {
        throw new Error('A senha deve ter pelo menos 6 caracteres');
      }
      throw new Error('Erro ao criar conta: ' + error.message);
    }
  },

  async logout() {
    try {
      await AuthRepository.logout();
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
      throw error;
    }
  },

  async isAuthenticated(): Promise<boolean> {
    const token = await SecureStorage.getToken();
    return token !== null;
  },

  async getToken(): Promise<string | null> {
    return await SecureStorage.getToken();
  }
};