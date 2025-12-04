/**
 * Service for syncing offline data with the server
 */

import { LocalStorageService, OfflineQueueItem } from './localStorageService';
import { DatabaseService } from './databaseService';
import { toast } from 'sonner';

export class SyncService {
  private static isSyncing = false;
  private static syncInterval: number | null = null;

  /**
   * Start monitoring online/offline status and sync when online
   */
  static startAutoSync(): void {
    // Listen for online event
    window.addEventListener('online', () => {
      console.log('Connection restored - syncing data...');
      toast.info('Conexão restaurada! Sincronizando dados...');
      this.syncOfflineData();
    });

    // Listen for offline event
    window.addEventListener('offline', () => {
      console.log('Connection lost - data will be saved locally');
      toast.warning('Sem conexão. Dados serão salvos localmente.');
    });

    // Check periodically when online
    this.syncInterval = window.setInterval(() => {
      if (navigator.onLine && !this.isSyncing) {
        this.syncOfflineData();
      }
    }, 60000); // Check every minute
  }

  /**
   * Stop auto sync
   */
  static stopAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  /**
   * Sync all offline data with the server
   */
  static async syncOfflineData(): Promise<void> {
    if (this.isSyncing || !navigator.onLine) {
      return;
    }

    this.isSyncing = true;
    const queue = LocalStorageService.getOfflineQueue();

    if (queue.length === 0) {
      this.isSyncing = false;
      return;
    }

    console.log(`Syncing ${queue.length} offline items...`);
    let successCount = 0;
    let failCount = 0;

    for (const item of queue) {
      try {
        await this.processQueueItem(item);
        LocalStorageService.removeFromOfflineQueue(item.id);
        successCount++;
      } catch (error) {
        console.error('Error syncing item:', item, error);
        failCount++;
        
        // If item is too old (> 7 days), remove it
        const age = Date.now() - item.timestamp;
        if (age > 7 * 24 * 60 * 60 * 1000) {
          console.log('Removing old queue item:', item.id);
          LocalStorageService.removeFromOfflineQueue(item.id);
        }
      }
    }

    this.isSyncing = false;

    if (successCount > 0) {
      toast.success(`${successCount} item(s) sincronizado(s) com sucesso!`);
    }
    
    if (failCount > 0) {
      toast.error(`Falha ao sincronizar ${failCount} item(s)`);
    }
  }

  /**
   * Process a single queue item
   */
  private static async processQueueItem(item: OfflineQueueItem): Promise<void> {
    switch (item.type) {
      case 'create_walk':
        await DatabaseService.createWalk(item.data);
        break;

      case 'update_walk':
        await DatabaseService.updateWalk(item.data.walkId, item.data.updates);
        break;

      case 'add_contact':
        await DatabaseService.addEmergencyContact(item.data);
        break;

      case 'delete_contact':
        await DatabaseService.deleteEmergencyContact(item.data.contactId);
        break;

      default:
        console.warn('Unknown queue item type:', item.type);
    }
  }

  /**
   * Check if currently online
   */
  static isOnline(): boolean {
    return navigator.onLine;
  }

  /**
   * Get pending sync count
   */
  static getPendingSyncCount(): number {
    return LocalStorageService.getOfflineQueue().length;
  }
}
