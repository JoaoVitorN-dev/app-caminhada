import React, { useState, useEffect } from 'react';
import { Bell, Settings, History as HistoryIcon, X, Check } from 'lucide-react';
import { SafeCard } from '../SafeCard';
import { SafeButton } from '../SafeButton';
import { Switch } from '../ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { NotificationService, NotificationHistory, NotificationPreferences } from '../../services/notificationService';
import { toast } from 'sonner';

interface NotificationsScreenProps {
  onBack: () => void;
}

export function NotificationsScreen({ onBack }: NotificationsScreenProps) {
  const [preferences, setPreferences] = useState<NotificationPreferences>(
    NotificationService.getPreferences()
  );
  const [history, setHistory] = useState<NotificationHistory[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = () => {
    const notificationHistory = NotificationService.getHistory();
    setHistory(notificationHistory);
    setUnreadCount(NotificationService.getUnreadCount());
  };

  const handlePreferenceChange = (key: keyof NotificationPreferences, value: boolean) => {
    const updated = { ...preferences, [key]: value };
    setPreferences(updated);
    NotificationService.setPreferences({ [key]: value });
  };

  const handleMarkAsRead = (id: string) => {
    NotificationService.markAsRead(id);
    loadHistory();
  };

  const handleMarkAllAsRead = () => {
    NotificationService.markAllAsRead();
    loadHistory();
    toast.success('Todas as notificações marcadas como lidas');
  };

  const handleClearHistory = () => {
    NotificationService.clearHistory();
    loadHistory();
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return 'Agora';
    if (minutes < 60) return `${minutes}min atrás`;
    if (hours < 24) return `${hours}h atrás`;
    return `${days}d atrás`;
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'success': return 'text-[#4ADE80]';
      case 'warning': return 'text-[#F59E0B]';
      case 'error': return 'text-[#EF4444]';
      case 'emergency': return 'text-[#DC2626]';
      default: return 'text-[#60A5FA]';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'success': return '✓';
      case 'warning': return '⚠️';
      case 'error': return '✕';
      case 'emergency': return '🚨';
      default: return 'ℹ️';
    }
  };

  return (
    <div className="min-h-screen bg-[#0F0F0F]">
      <div className="px-5 py-6 space-y-6">
        <Tabs defaultValue="preferences" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-[#181818] mb-6">
            <TabsTrigger value="preferences" className="data-[state=active]:bg-[#4ADE80] data-[state=active]:text-black">
              <Settings className="w-4 h-4 mr-2" />
              Preferências
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-[#4ADE80] data-[state=active]:text-black relative">
              <HistoryIcon className="w-4 h-4 mr-2" />
              Histórico
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="preferences" className="space-y-4">
            <SafeCard>
              <h3 className="text-white font-medium mb-4">Tipos de Notificação</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white">Início de Caminhada</p>
                    <p className="text-[#A1A1A1] text-sm">Notificar quando iniciar rastreamento</p>
                  </div>
                  <Switch
                    checked={preferences.walkStarted}
                    onCheckedChange={(checked: boolean) => handlePreferenceChange('walkStarted', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white">Fim de Caminhada</p>
                    <p className="text-[#A1A1A1] text-sm">Resumo ao finalizar caminhada</p>
                  </div>
                  <Switch
                    checked={preferences.walkEnded}
                    onCheckedChange={(checked: boolean) => handlePreferenceChange('walkEnded', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white">Emergências</p>
                    <p className="text-[#A1A1A1] text-sm">Alertas de emergência</p>
                  </div>
                  <Switch
                    checked={preferences.emergency}
                    onCheckedChange={(checked: boolean) => handlePreferenceChange('emergency', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white">Metas Alcançadas</p>
                    <p className="text-[#A1A1A1] text-sm">Conquistas e marcos</p>
                  </div>
                  <Switch
                    checked={preferences.goalAchieved}
                    onCheckedChange={(checked: boolean) => handlePreferenceChange('goalAchieved', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white">Bateria Fraca</p>
                    <p className="text-[#A1A1A1] text-sm">Avisos de bateria baixa</p>
                  </div>
                  <Switch
                    checked={preferences.lowBattery}
                    onCheckedChange={(checked: boolean) => handlePreferenceChange('lowBattery', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white">Lembretes</p>
                    <p className="text-[#A1A1A1] text-sm">Lembretes para caminhar</p>
                  </div>
                  <Switch
                    checked={preferences.walkReminder}
                    onCheckedChange={(checked: boolean) => handlePreferenceChange('walkReminder', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white">Contatos</p>
                    <p className="text-[#A1A1A1] text-sm">Novos contatos adicionados</p>
                  </div>
                  <Switch
                    checked={preferences.contactAdded}
                    onCheckedChange={(checked: boolean) => handlePreferenceChange('contactAdded', checked)}
                  />
                </div>
              </div>
            </SafeCard>

            <SafeCard>
              <h3 className="text-white font-medium mb-4">Opções de Som e Vibração</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white">Som</p>
                    <p className="text-[#A1A1A1] text-sm">Reproduzir som nas notificações</p>
                  </div>
                  <Switch
                    checked={preferences.sound}
                    onCheckedChange={(checked: boolean) => handlePreferenceChange('sound', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white">Vibração</p>
                    <p className="text-[#A1A1A1] text-sm">Vibrar ao receber notificações</p>
                  </div>
                  <Switch
                    checked={preferences.vibration}
                    onCheckedChange={(checked: boolean) => handlePreferenceChange('vibration', checked)}
                  />
                </div>
              </div>
            </SafeCard>

            <SafeButton
              variant="secondary"
              className="w-full"
              onClick={() => {
                NotificationService.resetPreferences();
                setPreferences(NotificationService.getPreferences());
              }}
            >
              Restaurar Padrões
            </SafeButton>
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            {unreadCount > 0 && (
              <div className="flex gap-2">
                <SafeButton
                  variant="secondary"
                  className="flex-1"
                  onClick={handleMarkAllAsRead}
                >
                  <Check className="w-4 h-4 mr-2" />
                  Marcar todas como lidas
                </SafeButton>
                <SafeButton
                  variant="secondary"
                  className="flex-1"
                  onClick={handleClearHistory}
                >
                  <X className="w-4 h-4 mr-2" />
                  Limpar histórico
                </SafeButton>
              </div>
            )}

            {history.length === 0 ? (
              <SafeCard>
                <div className="text-center py-8">
                  <Bell className="w-12 h-12 text-[#A1A1A1] mx-auto mb-3" />
                  <p className="text-[#A1A1A1]">Nenhuma notificação</p>
                  <p className="text-[#A1A1A1] text-sm mt-1">
                    Suas notificações aparecerão aqui
                  </p>
                </div>
              </SafeCard>
            ) : (
              <div className="space-y-3">
                {history.map((notification) => (
                  <SafeCard
                    key={notification.id}
                    className={`cursor-pointer transition-all ${
                      !notification.read
                        ? 'border-l-4 border-[#4ADE80] bg-[#181818]'
                        : 'bg-[#121212]'
                    }`}
                    onClick={() => handleMarkAsRead(notification.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`text-2xl ${getTypeColor(notification.type)}`}>
                        {getTypeIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h4 className="text-white font-medium">{notification.title}</h4>
                          <span className="text-[#A1A1A1] text-xs whitespace-nowrap">
                            {formatTimestamp(notification.timestamp)}
                          </span>
                        </div>
                        <p className="text-[#A1A1A1] text-sm">{notification.body}</p>
                      </div>
                    </div>
                  </SafeCard>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
