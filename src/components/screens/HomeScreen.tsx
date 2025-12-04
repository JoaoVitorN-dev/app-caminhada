import React, { useState, useEffect } from 'react';
import { MapPin, Users, History, Bell, BellOff, ChevronRight } from 'lucide-react';
import { SafeCard } from '../SafeCard';
import { SafeButton } from '../SafeButton';
import { ContactItem } from '../ContactItem';
import { ActivityCard } from '../ActivityCard';
import { DatabaseService, EmergencyContact, Walk } from '../../services/databaseService';
import { NotificationService } from '../../services/notificationService';
import { auth } from '../../services/firebase';
import { toast } from 'sonner';

interface HomeScreenProps {
  onStartWalk: () => void;
  onNavigateContacts: () => void;
  onNavigateHistory: () => void;
  onMenuClick: () => void;
}

export function HomeScreen({ onStartWalk, onNavigateContacts, onNavigateHistory, onMenuClick }: HomeScreenProps) {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [recentWalks, setRecentWalks] = useState<Walk[]>([]);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    checkNotificationPermission();
  }, []);

  const loadData = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      const [contactsData, walksData] = await Promise.all([
        DatabaseService.getEmergencyContacts(user.uid),
        DatabaseService.getUserWalks(user.uid, 2),
      ]);

      setContacts(contactsData.slice(0, 3));
      setRecentWalks(walksData);
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const checkNotificationPermission = () => {
    setNotificationsEnabled(NotificationService.isPermissionGranted());
  };

  const handleRequestNotification = async () => {
    const granted = await NotificationService.requestPermission();
    setNotificationsEnabled(granted);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const formatDistance = (meters: number) => {
    return `${(meters / 1000).toFixed(1)} km`;
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}min`;
    }
    return `${minutes}min`;
  };

  const getAvatarColor = (index: number) => {
    const colors = ['#60A5FA', '#F472B6', '#A78BFA', '#34D399', '#FBBF24'];
    return colors[index % colors.length];
  };

  return (
    <div className="min-h-screen bg-[#0F0F0F]">
      <div className="px-5 py-6 space-y-6">
        <SafeCard onClick={onStartWalk} className="bg-gradient-to-br from-[#4ADE80] to-[#22C55E] cursor-pointer hover:shadow-[0_8px_24px_rgba(74,222,128,0.3)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-black text-xl font-semibold mb-1">Iniciar Caminhada</h2>
              <p className="text-black/70 text-sm">Comece a rastrear sua jornada</p>
            </div>
            <div className="w-14 h-14 bg-black/10 rounded-full flex items-center justify-center">
              <MapPin className="w-7 h-7 text-black" />
            </div>
          </div>
        </SafeCard>

        {!notificationsEnabled && (
          <SafeCard className="border border-[#4ADE80]/30">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-[#4ADE80]/10 rounded-full flex items-center justify-center flex-shrink-0">
                <BellOff className="w-5 h-5 text-[#4ADE80]" />
              </div>
              <div className="flex-1">
                <h3 className="text-white font-medium mb-1">Ativar Notificações</h3>
                <p className="text-[#A1A1A1] text-sm mb-3">
                  Receba alertas sobre suas caminhadas e emergências
                </p>
                <SafeButton onClick={handleRequestNotification} className="w-full">
                  <Bell className="w-4 h-4 mr-2 inline" />
                  Ativar Agora
                </SafeButton>
              </div>
            </div>
          </SafeCard>
        )}

        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#4ADE80]" />
              <h3 className="text-white font-medium">Contatos de Emergência</h3>
            </div>
            <button onClick={onNavigateContacts} className="text-[#60A5FA] text-sm flex items-center gap-1">
              Ver todos
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <SafeCard>
            {contacts.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 text-[#A1A1A1] mx-auto mb-3" />
                <p className="text-[#A1A1A1]">Nenhum contato adicionado</p>
                <p className="text-[#A1A1A1] text-sm mt-1">
                  Adicione contatos para emergências
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[rgba(255,255,255,0.06)]">
                {contacts.map((contact, index) => (
                  <ContactItem
                    key={contact.id}
                    name={contact.name}
                    email={contact.email || contact.phone}
                    avatarColor={getAvatarColor(index)}
                    onShare={() => toast.success('Compartilhando localização')}
                    onCall={() => {
                      window.location.href = `tel:${contact.phone}`;
                    }}
                  />
                ))}
              </div>
            )}
          </SafeCard>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-[#4ADE80]" />
              <h3 className="text-white font-medium">Caminhadas Recentes</h3>
            </div>
            <button onClick={onNavigateHistory} className="text-[#60A5FA] text-sm flex items-center gap-1">
              Ver todas
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {recentWalks.length === 0 ? (
            <SafeCard>
              <div className="text-center py-8">
                <History className="w-12 h-12 text-[#A1A1A1] mx-auto mb-3" />
                <p className="text-[#A1A1A1]">Nenhuma caminhada registrada</p>
                <p className="text-[#A1A1A1] text-sm mt-1">
                  Inicie sua primeira caminhada agora
                </p>
              </div>
            </SafeCard>
          ) : (
            <div className="space-y-3">
              {recentWalks.map((walk) => (
                <ActivityCard
                  key={walk.id}
                  date={formatDate(walk.startTime)}
                  distance={formatDistance(walk.distance)}
                  duration={formatDuration(walk.duration)}
                  startLocation={walk.positions[0] ? `${walk.positions[0].latitude.toFixed(4)}, ${walk.positions[0].longitude.toFixed(4)}` : 'Desconhecido'}
                  endLocation={walk.positions[walk.positions.length - 1] ? `${walk.positions[walk.positions.length - 1].latitude.toFixed(4)}, ${walk.positions[walk.positions.length - 1].longitude.toFixed(4)}` : 'Desconhecido'}
                  onViewRoute={() => toast.info('Visualização de rota em desenvolvimento')}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
