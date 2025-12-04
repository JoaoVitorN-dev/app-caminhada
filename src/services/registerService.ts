import { sendEmailVerification } from 'firebase/auth';
import { AuthRepository } from '../repositories/AuthRepository';

const API_BASE_URL = 'http://localhost:3000';

export async function registerWithEmail(email: string, password: string) {
  try {
    const { user, token } = await AuthRepository.register(email, password);
    return { user, token };
  } catch (error: any) {
    throw error;
  }
}

export async function createUser(token: string, userData: any) {
  try {
    const response = await fetch(`${API_BASE_URL}/usuario`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(userData),
    });

    return await response.json();
  } catch (error) {
    console.error('Erro ao enviar dados ao backend:', error);
    throw error;
  }
}
