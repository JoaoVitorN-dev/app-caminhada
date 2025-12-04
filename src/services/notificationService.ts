import { toast } from 'sonner';

export interface NotificationPermission {
  granted: boolean;
  denied: boolean;
  default: boolean;
}

export interface NotificationHistory {
  id: string;
  title: string;
  body: string;
  timestamp: Date;
  tag: string;
  read: boolean;
  type: 'info' | 'success' | 'warning' | 'error' | 'emergency';
}

export interface NotificationPreferences {
  walkStarted: boolean;
  walkEnded: boolean;
  emergency: boolean;
  contactAdded: boolean;
  goalAchieved: boolean;
  lowBattery: boolean;
  walkReminder: boolean;
  helpRequest: boolean;
  sound: boolean;
  vibration: boolean;
}

export class NotificationService {
  private static vapidKey = '';
  private static notificationHistory: NotificationHistory[] = [];
  private static readonly MAX_HISTORY = 50;
  
  private static defaultPreferences: NotificationPreferences = {
    walkStarted: true,
    walkEnded: true,
    emergency: true,
    contactAdded: true,
    goalAchieved: true,
    lowBattery: true,
    walkReminder: true,
    helpRequest: true,
    sound: true,
    vibration: true,
  };

  private static preferences: NotificationPreferences = { ...this.defaultPreferences };

  static async requestPermission(): Promise<boolean> {
    try {
      if (!('Notification' in window)) {
        console.warn('Este navegador não suporta notificações');
        toast.error('Notificações não são suportadas neste navegador');
        return false;
      }

      const permission = await Notification.requestPermission();

      if (permission === 'granted') {
        toast.success('Notificações ativadas com sucesso!');
        return true;
      } else if (permission === 'denied') {
        toast.error('Permissão para notificações negada');
        return false;
      }

      return false;
    } catch (error) {
      console.error('Erro ao solicitar permissão de notificação:', error);
      return false;
    }
  }

  static isPermissionGranted(): boolean {
    if (!('Notification' in window)) {
      return false;
    }
    return Notification.permission === 'granted';
  }

  static sendNotification(title: string, options?: NotificationOptions): void {
    if (!this.isPermissionGranted()) {
      console.warn('Permissão de notificação não concedida');
      return;
    }

    try {
      const notification = new Notification(title, {
        icon: '/logo.png',
        badge: '/logo.png',
        ...options,
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      setTimeout(() => notification.close(), 5000);
    } catch (error) {
      console.error('Erro ao enviar notificação:', error);
    }
  }

  static notifyWalkStarted(contactsCount: number): void {
    this.sendEnhancedNotification(
      'Caminhada Iniciada',
      {
        body: `Você está sendo rastreado. ${contactsCount} contatos foram notificados.`,
        icon: '/logo.png',
        tag: 'walk-started',
        type: 'success',
      },
      'walkStarted'
    );
  }

  static notifyWalkEnded(distance: number, duration: number): void {
    const distanceKm = (distance / 1000).toFixed(1);
    const durationMin = Math.floor(duration / 60);

    this.sendEnhancedNotification(
      'Caminhada Finalizada',
      {
        body: `Você percorreu ${distanceKm} km em ${durationMin} minutos.`,
        icon: '/logo.png',
        tag: 'walk-ended',
        type: 'success',
      },
      'walkEnded'
    );
  }

  static notifyEmergency(message: string): void {
    this.sendEnhancedNotification(
      '🚨 ALERTA DE EMERGÊNCIA',
      {
        body: message,
        icon: '/logo.png',
        tag: 'emergency',
        requireInteraction: true,
        type: 'emergency',
      },
      'emergency'
    );
  }

  static notifyContactAdded(contactName: string): void {
    this.sendEnhancedNotification(
      'Contato Adicionado',
      {
        body: `${contactName} foi adicionado aos seus contatos de emergência.`,
        icon: '/logo.png',
        tag: 'contact-added',
        type: 'success',
      },
      'contactAdded'
    );
  }

  static notifyLocationShared(contactName: string): void {
    this.sendEnhancedNotification(
      'Localização Compartilhada',
      {
        body: `Sua localização foi compartilhada com ${contactName}.`,
        icon: '/logo.png',
        tag: 'location-shared',
        type: 'info',
      },
      'walkStarted'
    );
  }

  static notifyLowBattery(): void {
    this.sendEnhancedNotification(
      '⚠️ Bateria Fraca',
      {
        body: 'Bateria abaixo de 20%. Considere encerrar a caminhada.',
        icon: '/logo.png',
        tag: 'low-battery',
        requireInteraction: true,
        type: 'warning',
      },
      'lowBattery'
    );
  }

  static notifyGoalAchieved(goalType: 'distance' | 'duration', value: number): void {
    const message = goalType === 'distance'
      ? `Você alcançou ${value} km!`
      : `Você completou ${value} minutos de caminhada!`;

    this.sendEnhancedNotification(
      '🎉 Meta Alcançada!',
      {
        body: message,
        icon: '/logo.png',
        tag: 'goal-achieved',
        type: 'success',
      },
      'goalAchieved'
    );
  }

  static notifyWalkReminder(): void {
    this.sendEnhancedNotification(
      'Hora de Caminhar! 🚶',
      {
        body: 'Você não registra uma caminhada há alguns dias. Que tal dar uma volta?',
        icon: '/logo.png',
        tag: 'walk-reminder',
        type: 'info',
      },
      'walkReminder'
    );
  }

  static notifyHelpRequest(senderName: string, location: string): void {
    this.sendEnhancedNotification(
      '🆘 Pedido de Ajuda',
      {
        body: `${senderName} precisa de ajuda em ${location}`,
        icon: '/logo.png',
        tag: 'help-request',
        requireInteraction: true,
        type: 'emergency',
      },
      'helpRequest'
    );
  }

  static notifySpeedWarning(speed: number): void {
    this.sendEnhancedNotification(
      '⚠️ Alerta de Velocidade',
      {
        body: `Velocidade incomum detectada: ${speed.toFixed(1)} km/h`,
        icon: '/logo.png',
        tag: 'speed-warning',
        type: 'warning',
      },
      'emergency'
    );
  }

  static notifyPauseDetected(): void {
    this.sendEnhancedNotification(
      '⚠️ Pausa Detectada',
      {
        body: 'Você está parado há algum tempo. Tudo bem?',
        icon: '/logo.png',
        tag: 'pause-detected',
        type: 'warning',
      },
      'emergency'
    );
  }

  private static sendEnhancedNotification(
    title: string,
    options: NotificationOptions & { type: 'info' | 'success' | 'warning' | 'error' | 'emergency' },
    preferenceKey: keyof NotificationPreferences
  ): void {
    // Check if this notification type is enabled
    if (!this.preferences[preferenceKey]) {
      return;
    }

    // Send notification
    this.sendNotification(title, options);

    // Add to history
    const historyItem: NotificationHistory = {
      id: Date.now().toString(),
      title,
      body: options.body || '',
      timestamp: new Date(),
      tag: options.tag || '',
      read: false,
      type: options.type,
    };

    this.notificationHistory.unshift(historyItem);
    
    // Keep history under MAX_HISTORY
    if (this.notificationHistory.length > this.MAX_HISTORY) {
      this.notificationHistory = this.notificationHistory.slice(0, this.MAX_HISTORY);
    }

    // Persist to localStorage
    this.saveHistory();
  }

  static getPreferences(): NotificationPreferences {
    const saved = localStorage.getItem('notification-preferences');
    if (saved) {
      try {
        this.preferences = { ...this.defaultPreferences, ...JSON.parse(saved) };
      } catch (error) {
        console.error('Error loading preferences:', error);
      }
    }
    return this.preferences;
  }

  static setPreferences(prefs: Partial<NotificationPreferences>): void {
    this.preferences = { ...this.preferences, ...prefs };
    localStorage.setItem('notification-preferences', JSON.stringify(this.preferences));
  }

  static resetPreferences(): void {
    this.preferences = { ...this.defaultPreferences };
    localStorage.setItem('notification-preferences', JSON.stringify(this.preferences));
  }

  static getHistory(): NotificationHistory[] {
    const saved = localStorage.getItem('notification-history');
    if (saved) {
      try {
        this.notificationHistory = JSON.parse(saved).map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp),
        }));
      } catch (error) {
        console.error('Error loading history:', error);
      }
    }
    return this.notificationHistory;
  }

  static getUnreadCount(): number {
    return this.notificationHistory.filter(n => !n.read).length;
  }

  static markAsRead(id: string): void {
    const notification = this.notificationHistory.find(n => n.id === id);
    if (notification) {
      notification.read = true;
      this.saveHistory();
    }
  }

  static markAllAsRead(): void {
    this.notificationHistory.forEach(n => n.read = true);
    this.saveHistory();
  }

  static clearHistory(): void {
    this.notificationHistory = [];
    localStorage.removeItem('notification-history');
  }

  private static saveHistory(): void {
    localStorage.setItem('notification-history', JSON.stringify(this.notificationHistory));
  }

  static async registerServiceWorker(): Promise<ServiceWorkerRegistration | undefined> {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        console.log('Service Worker registered:', registration);
        return registration;
      } catch (error) {
        console.error('Service Worker registration failed:', error);
        return undefined;
      }
    }
    return undefined;
  }
}