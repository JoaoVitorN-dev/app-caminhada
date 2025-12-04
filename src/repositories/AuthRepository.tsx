import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { SecureStorage } from '../storage/secureStorage';
import { auth } from '../services/firebase';

export const AuthRepository = {
  async login(email: string, password: string) {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    const token = await user.getIdToken();


    return { user, token };
  },

  async getSavedToken() {
    return await SecureStorage.getToken();
  },

  async logout() {
    await SecureStorage.clearToken();
  },

  async register(email: string, password: string) {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    const user = credential.user;

    const token = await user.getIdToken();


    return { user, token };
  },
};