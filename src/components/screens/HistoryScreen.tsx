import React, { useState, useEffect } from 'react';
import { History, TrendingUp, Clock, Flame, Calendar } from 'lucide-react';
import { SafeCard } from '../SafeCard';
import { ActivityCard } from '../ActivityCard';
import { DatabaseService, Walk } from '../../services/databaseService';
import { LocalStorageService } from '../../services/localStorageService';
import { auth } from '../../services/firebase';
import { toast } from 'sonner';

interface HistoryScreenProps {
  onBack: () => void;
}

export function HistoryScreen({ onBack }: HistoryScreenProps) {
  const [walks, setWalks] = useState<Walk[]>([]);
  const [stats, setStats] = useState({
    totalWalks: 0,
    totalDistance: 0,
    totalDuration: 0,
    totalCalories: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      // Carregar do cache local primeiro
      const cachedWalks = LocalStorageService.getWalks();
      if (cachedWalks.length > 0) {
        const completed = cachedWalks.filter(w => w.status === 'completed');
        setWalks(completed);
        calculateStats(completed);
      }

      const user = auth.currentUser;
      if (!user) return;

      // Tentar carregar do servidor
      try {
        const [walksData, statsData] = await Promise.all([
          DatabaseService.getUserWalks(user.uid, 50),
          DatabaseService.getUserStats(user.uid),
        ]);

        const completed = walksData.filter(w => w.status === 'completed');
        setWalks(completed);
        setStats(statsData);
        
        // Atualizar cache local
        LocalStorageService.saveWalks(walksData);
        LocalStorageService.saveUserStats(statsData);
      } catch (error) {
        console.error('Erro ao carregar do servidor:', error);
        if (cachedWalks.length === 0) {
          toast.error('Erro ao carregar histórico');
        } else {
          toast.warning('Mostrando histórico salvo localmente');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (walksData: Walk[]) => {
    const stats = {
      totalWalks: walksData.length,
      totalDistance: walksData.reduce((sum, w) => sum + w.distance, 0),
      totalDuration: walksData.reduce((sum, w) => sum + w.duration, 0),
      totalCalories: walksData.reduce((sum, w) => sum + w.calories, 0),
    };
    setStats(stats);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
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

  return (
    <div className="min-h-screen bg-[#0F0F0F]">
      <div className="px-5 py-6 space-y-6">
        <div className="grid grid-cols-2 gap-3">
          <SafeCard className="bg-gradient-to-br from-[#4ADE80]/10 to-[#22C55E]/5 border border-[#4ADE80]/20">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[#A1A1A1] text-sm mb-1">Caminhadas</p>
                <p className="text-white text-2xl font-bold">{stats.totalWalks}</p>
              </div>
              <div className="w-10 h-10 bg-[#4ADE80]/20 rounded-full flex items-center justify-center">
                <Calendar className="w-5 h-5 text-[#4ADE80]" />
              </div>
            </div>
          </SafeCard>

          <SafeCard className="bg-gradient-to-br from-[#60A5FA]/10 to-[#3B82F6]/5 border border-[#60A5FA]/20">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[#A1A1A1] text-sm mb-1">Distância</p>
                <p className="text-white text-2xl font-bold">
                  {(stats.totalDistance / 1000).toFixed(1)}
                </p>
                <p className="text-[#A1A1A1] text-xs">km</p>
              </div>
              <div className="w-10 h-10 bg-[#60A5FA]/20 rounded-full flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-[#60A5FA]" />
              </div>
            </div>
          </SafeCard>

          <SafeCard className="bg-gradient-to-br from-[#F472B6]/10 to-[#EC4899]/5 border border-[#F472B6]/20">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[#A1A1A1] text-sm mb-1">Tempo</p>
                <p className="text-white text-2xl font-bold">
                  {Math.floor(stats.totalDuration / 3600)}
                </p>
                <p className="text-[#A1A1A1] text-xs">horas</p>
              </div>
              <div className="w-10 h-10 bg-[#F472B6]/20 rounded-full flex items-center justify-center">
                <Clock className="w-5 h-5 text-[#F472B6]" />
              </div>
            </div>
          </SafeCard>

          <SafeCard className="bg-gradient-to-br from-[#FB923C]/10 to-[#F97316]/5 border border-[#FB923C]/20">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[#A1A1A1] text-sm mb-1">Calorias</p>
                <p className="text-white text-2xl font-bold">{stats.totalCalories}</p>
                <p className="text-[#A1A1A1] text-xs">kcal</p>
              </div>
              <div className="w-10 h-10 bg-[#FB923C]/20 rounded-full flex items-center justify-center">
                <Flame className="w-5 h-5 text-[#FB923C]" />
              </div>
            </div>
          </SafeCard>
        </div>

        {loading ? (
          <SafeCard>
            <div className="text-center py-8">
              <p className="text-[#A1A1A1]">Carregando...</p>
            </div>
          </SafeCard>
        ) : walks.length === 0 ? (
          <SafeCard>
            <div className="text-center py-8">
              <History className="w-12 h-12 text-[#A1A1A1] mx-auto mb-3" />
              <p className="text-[#A1A1A1]">Nenhuma caminhada registrada</p>
              <p className="text-[#A1A1A1] text-sm mt-1">
                Suas caminhadas aparecerão aqui
              </p>
            </div>
          </SafeCard>
        ) : (
          <div className="space-y-3">
            {walks.map((walk) => (
              <ActivityCard
                key={walk.id}
                date={formatDate(walk.startTime)}
                distance={formatDistance(walk.distance)}
                duration={formatDuration(walk.duration)}
                startLocation={
                  walk.positions[0]
                    ? `${walk.positions[0].latitude.toFixed(4)}, ${walk.positions[0].longitude.toFixed(4)}`
                    : 'Desconhecido'
                }
                endLocation={
                  walk.positions[walk.positions.length - 1]
                    ? `${walk.positions[walk.positions.length - 1].latitude.toFixed(4)}, ${walk.positions[walk.positions.length - 1].longitude.toFixed(4)}`
                    : 'Desconhecido'
                }
                onViewRoute={() => toast.info('Visualização de rota em desenvolvimento')}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
