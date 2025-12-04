import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { Position, TrackingStats } from './geolocationService';

export interface Walk {
  id?: string;
  userId: string;
  startTime: Date;
  endTime?: Date;
  duration: number;
  distance: number;
  averageSpeed: number;
  steps: number;
  calories: number;
  positions: Position[];
  status: 'active' | 'completed' | 'cancelled';
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UserProfile {
  id?: string;
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  emergencyContacts?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface EmergencyContact {
  id?: string;
  userId: string;
  name: string;
  phone: string;
  email?: string;
  relationship?: string;
  createdAt?: Date;
}

export class DatabaseService {


  static async createWalk(walk: Omit<Walk, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'walks'), {
        ...walk,
        startTime: Timestamp.fromDate(walk.startTime),
        endTime: walk.endTime ? Timestamp.fromDate(walk.endTime) : null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
      console.error('Erro ao criar caminhada:', error);
      throw new Error('Erro ao salvar caminhada no banco de dados');
    }
  }

  static async updateWalk(walkId: string, updates: Partial<Walk>): Promise<void> {
    try {
      const walkRef = doc(db, 'walks', walkId);
      const updateData: any = {
        ...updates,
        updatedAt: serverTimestamp(),
      };

      if (updates.startTime) {
        updateData.startTime = Timestamp.fromDate(updates.startTime);
      }
      if (updates.endTime) {
        updateData.endTime = Timestamp.fromDate(updates.endTime);
      }

      await updateDoc(walkRef, updateData);
    } catch (error) {
      console.error('Erro ao atualizar caminhada:', error);
      throw new Error('Erro ao atualizar caminhada');
    }
  }

  static async finishWalk(walkId: string, stats: TrackingStats): Promise<void> {
    try {
      await this.updateWalk(walkId, {
        endTime: new Date(),
        duration: stats.duration,
        distance: stats.distance,
        averageSpeed: stats.speed,
        positions: stats.positions,
        status: 'completed',
      });
    } catch (error) {
      console.error('Erro ao finalizar caminhada:', error);
      throw error;
    }
  }

  static async getWalk(walkId: string): Promise<Walk | null> {
    try {
      const walkDoc = await getDoc(doc(db, 'walks', walkId));

      if (!walkDoc.exists()) {
        return null;
      }

      const data = walkDoc.data();
      return {
        id: walkDoc.id,
        ...data,
        startTime: data.startTime?.toDate(),
        endTime: data.endTime?.toDate(),
        createdAt: data.createdAt?.toDate(),
        updatedAt: data.updatedAt?.toDate(),
      } as Walk;
    } catch (error) {
      console.error('Erro ao buscar caminhada:', error);
      throw new Error('Erro ao buscar caminhada');
    }
  }

  static async getUserWalks(userId: string, limitCount: number = 50): Promise<Walk[]> {
    try {
      const q = query(
        collection(db, 'walks'),
        where('userId', '==', userId),
        orderBy('startTime', 'desc'),
        limit(limitCount)
      );

      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          startTime: data.startTime?.toDate(),
          endTime: data.endTime?.toDate(),
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate(),
        } as Walk;
      });
    } catch (error) {
      console.error('Erro ao buscar caminhadas do usuário:', error);
      throw new Error('Erro ao buscar histórico de caminhadas');
    }
  }

  static async deleteWalk(walkId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'walks', walkId));
    } catch (error) {
      console.error('Erro ao deletar caminhada:', error);
      throw new Error('Erro ao deletar caminhada');
    }
  }


  static async saveUserProfile(profile: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> {
    try {
      const userRef = doc(db, 'users', profile.uid);
      const userDoc = await getDoc(userRef);

      if (userDoc.exists()) {
        await updateDoc(userRef, {
          ...profile,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, 'users'), {
          ...profile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      throw new Error('Erro ao salvar perfil do usuário');
    }
  }

  static async getUserProfile(uid: string): Promise<UserProfile | null> {
    try {
      const q = query(
        collection(db, 'users'),
        where('uid', '==', uid),
        limit(1)
      );

      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        return null;
      }

      const doc = querySnapshot.docs[0];
      const data = doc.data();

      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate(),
        updatedAt: data.updatedAt?.toDate(),
      } as UserProfile;
    } catch (error) {
      console.error('Erro ao buscar perfil:', error);
      throw new Error('Erro ao buscar perfil do usuário');
    }
  }


  static async addEmergencyContact(contact: Omit<EmergencyContact, 'id' | 'createdAt'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'emergency_contacts'), {
        ...contact,
        createdAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
      console.error('Erro ao adicionar contato:', error);
      throw new Error('Erro ao adicionar contato de emergência');
    }
  }

  static async getEmergencyContacts(userId: string): Promise<EmergencyContact[]> {
    try {
      const q = query(
        collection(db, 'emergency_contacts'),
        where('userId', '==', userId)
      );

      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate(),
        } as EmergencyContact;
      });
    } catch (error) {
      console.error('Erro ao buscar contatos:', error);
      throw new Error('Erro ao buscar contatos de emergência');
    }
  }

  static async updateEmergencyContact(contactId: string, updates: Partial<EmergencyContact>): Promise<void> {
    try {
      const contactRef = doc(db, 'emergency_contacts', contactId);
      await updateDoc(contactRef, updates);
    } catch (error) {
      console.error('Erro ao atualizar contato:', error);
      throw new Error('Erro ao atualizar contato');
    }
  }

  static async deleteEmergencyContact(contactId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'emergency_contacts', contactId));
    } catch (error) {
      console.error('Erro ao deletar contato:', error);
      throw new Error('Erro ao deletar contato');
    }
  }


  static async getUserStats(userId: string): Promise<{
    totalWalks: number;
    totalDistance: number;
    totalDuration: number;
    totalCalories: number;
  }> {
    try {
      const walks = await this.getUserWalks(userId, 1000);

      const stats = walks.reduce((acc, walk) => {
        if (walk.status === 'completed') {
          return {
            totalWalks: acc.totalWalks + 1,
            totalDistance: acc.totalDistance + walk.distance,
            totalDuration: acc.totalDuration + walk.duration,
            totalCalories: acc.totalCalories + walk.calories,
          };
        }
        return acc;
      }, {
        totalWalks: 0,
        totalDistance: 0,
        totalDuration: 0,
        totalCalories: 0,
      });

      return stats;
    } catch (error) {
      console.error('Erro ao calcular estatísticas:', error);
      throw new Error('Erro ao calcular estatísticas');
    }
  }
}