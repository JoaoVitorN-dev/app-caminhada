/**
 * Service for managing local storage persistence
 * Provides offline support and data caching
 */

import { Walk, EmergencyContact } from './databaseService';
import { Position } from './geolocationService';

const STORAGE_KEYS = {
  WALKS: 'safewalk_walks',
  CONTACTS: 'safewalk_contacts',
  CURRENT_WALK: 'safewalk_current_walk',
  USER_STATS: 'safewalk_user_stats',
  OFFLINE_QUEUE: 'safewalk_offline_queue',
};

export interface OfflineQueueItem {
  id: string;
  type: 'create_walk' | 'update_walk' | 'add_contact' | 'delete_contact';
  data: any;
  timestamp: number;
}

export interface CurrentWalkData {
  walkId: string | null;
  startTime: Date;
  positions: Position[];
  duration: number;
  distance: number;
  speed: number;
  steps: number;
  calories: number;
}

export class LocalStorageService {
  
  // ==================== WALKS ====================
  
  static saveWalks(walks: Walk[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.WALKS, JSON.stringify(walks));
    } catch (error) {
      console.error('Error saving walks to localStorage:', error);
    }
  }

  static getWalks(): Walk[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.WALKS);
      if (!stored) return [];
      
      const walks = JSON.parse(stored);
      return walks.map((walk: any) => ({
        ...walk,
        startTime: new Date(walk.startTime),
        endTime: walk.endTime ? new Date(walk.endTime) : undefined,
        createdAt: walk.createdAt ? new Date(walk.createdAt) : undefined,
        updatedAt: walk.updatedAt ? new Date(walk.updatedAt) : undefined,
      }));
    } catch (error) {
      console.error('Error loading walks from localStorage:', error);
      return [];
    }
  }

  static addWalk(walk: Walk): void {
    const walks = this.getWalks();
    walks.unshift(walk);
    this.saveWalks(walks);
  }

  static updateWalkById(walkId: string, updates: Partial<Walk>): void {
    const walks = this.getWalks();
    const index = walks.findIndex(w => w.id === walkId);
    if (index !== -1) {
      walks[index] = { ...walks[index], ...updates };
      this.saveWalks(walks);
    }
  }

  // ==================== CURRENT WALK ====================
  
  static saveCurrentWalk(data: CurrentWalkData): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CURRENT_WALK, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving current walk:', error);
    }
  }

  static getCurrentWalk(): CurrentWalkData | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CURRENT_WALK);
      if (!stored) return null;
      
      const data = JSON.parse(stored);
      return {
        ...data,
        startTime: new Date(data.startTime),
      };
    } catch (error) {
      console.error('Error loading current walk:', error);
      return null;
    }
  }

  static clearCurrentWalk(): void {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_WALK);
  }

  // ==================== CONTACTS ====================
  
  static saveContacts(contacts: EmergencyContact[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(contacts));
    } catch (error) {
      console.error('Error saving contacts to localStorage:', error);
    }
  }

  static getContacts(): EmergencyContact[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CONTACTS);
      if (!stored) return [];
      
      const contacts = JSON.parse(stored);
      return contacts.map((contact: any) => ({
        ...contact,
        createdAt: contact.createdAt ? new Date(contact.createdAt) : undefined,
      }));
    } catch (error) {
      console.error('Error loading contacts from localStorage:', error);
      return [];
    }
  }

  static addContact(contact: EmergencyContact): void {
    const contacts = this.getContacts();
    contacts.push(contact);
    this.saveContacts(contacts);
  }

  static removeContact(contactId: string): void {
    const contacts = this.getContacts();
    const filtered = contacts.filter(c => c.id !== contactId);
    this.saveContacts(filtered);
  }

  // ==================== USER STATS ====================
  
  static saveUserStats(stats: any): void {
    try {
      localStorage.setItem(STORAGE_KEYS.USER_STATS, JSON.stringify(stats));
    } catch (error) {
      console.error('Error saving user stats:', error);
    }
  }

  static getUserStats(): any {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER_STATS);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error('Error loading user stats:', error);
      return null;
    }
  }

  // ==================== OFFLINE QUEUE ====================
  
  static addToOfflineQueue(item: Omit<OfflineQueueItem, 'id' | 'timestamp'>): void {
    try {
      const queue = this.getOfflineQueue();
      const newItem: OfflineQueueItem = {
        ...item,
        id: Date.now().toString(),
        timestamp: Date.now(),
      };
      queue.push(newItem);
      localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(queue));
    } catch (error) {
      console.error('Error adding to offline queue:', error);
    }
  }

  static getOfflineQueue(): OfflineQueueItem[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading offline queue:', error);
      return [];
    }
  }

  static removeFromOfflineQueue(itemId: string): void {
    try {
      const queue = this.getOfflineQueue();
      const filtered = queue.filter(item => item.id !== itemId);
      localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(filtered));
    } catch (error) {
      console.error('Error removing from offline queue:', error);
    }
  }

  static clearOfflineQueue(): void {
    localStorage.removeItem(STORAGE_KEYS.OFFLINE_QUEUE);
  }

  // ==================== UTILITIES ====================
  
  static clearAllData(): void {
    Object.values(STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
  }

  static getStorageSize(): number {
    let total = 0;
    for (const key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        total += localStorage[key].length + key.length;
      }
    }
    return total;
  }
}
