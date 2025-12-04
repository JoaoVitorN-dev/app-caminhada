const TOKEN_KEY = 'user_token';

export const SecureStorage = {
  saveToken: async (token: string) => {
    localStorage.setItem(TOKEN_KEY, token);
  },

  getToken: async (): Promise<string | null> => {
    return localStorage.getItem(TOKEN_KEY);
  },

  clearToken: async () => {
    localStorage.removeItem(TOKEN_KEY);
  },
};