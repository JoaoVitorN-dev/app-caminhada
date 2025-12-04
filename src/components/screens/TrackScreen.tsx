import React, { useState, useEffect } from 'react';
import { Square, Navigation, Clock, MapPin, AlertCircle, ArrowLeft, AlertTriangle } from 'lucide-react';
import { FAB } from '../FAB';
import { SafeCard } from '../SafeCard';
import { SafeButton } from '../SafeButton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { geolocationService, Position } from '../../services/geolocationService';
import { TrackingMap } from '../TrackingMap';
import { DatabaseService } from '../../services/databaseService';
import { NotificationService } from '../../services/notificationService';
import { LocalStorageService } from '../../services/localStorageService';
import { auth } from '../../services/firebase';
import { toast } from 'sonner';

interface TrackScreenProps {
  onFinish: () => void;
}

export function TrackScreen({ onFinish }: TrackScreenProps) {
  const [duration, setDuration] = useState(0);
  const [distance, setDistance] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [steps, setSteps] = useState(0);
  const [calories, setCalories] = useState(0);
  const [currentPosition, setCurrentPosition] = useState<Position | null>(null);
  const [positions, setPositions] = useState<Position[]>([]);
  const [showFinishDialog, setShowFinishDialog] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [currentWalkId, setCurrentWalkId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastDbUpdate, setLastDbUpdate] = useState(Date.now());
  const [milestonesReached, setMilestonesReached] = useState<Set<string>>(new Set());

  // Recuperar caminhada em progresso ao iniciar
  useEffect(() => {
    const savedWalk = LocalStorageService.getCurrentWalk();
    if (savedWalk) {
      setCurrentWalkId(savedWalk.walkId);
      setPositions(savedWalk.positions);
      setDuration(savedWalk.duration);
      setDistance(savedWalk.distance);
      setSpeed(savedWalk.speed);
      setSteps(savedWalk.steps);
      setCalories(savedWalk.calories);
      if (savedWalk.positions.length > 0) {
        setCurrentPosition(savedWalk.positions[savedWalk.positions.length - 1]);
      }
    }
  }, []);

  // Persistir estado atual periodicamente
  useEffect(() => {
    if (isTracking && currentWalkId) {
      LocalStorageService.saveCurrentWalk({
        walkId: currentWalkId,
        startTime: new Date(),
        positions,
        duration,
        distance,
        speed,
        steps,
        calories,
      });
    }
  }, [duration, distance, positions, isTracking, currentWalkId, speed, steps, calories]);

  // Monitorar progresso e disparar notificações
  useEffect(() => {
    // Verificar metas de distância
    const distanceKm = distance / 1000;
    const milestones = [1, 2, 5, 10, 15, 20];
    
    milestones.forEach(milestone => {
      if (distanceKm >= milestone && !milestonesReached.has(`distance-${milestone}`)) {
        NotificationService.notifyGoalAchieved('distance', milestone);
        setMilestonesReached(prev => new Set(prev).add(`distance-${milestone}`));
      }
    });

    // Verificar metas de duração (em minutos)
    const durationMin = Math.floor(duration / 60);
    const durationMilestones = [15, 30, 45, 60, 90, 120];
    
    durationMilestones.forEach(milestone => {
      if (durationMin >= milestone && !milestonesReached.has(`duration-${milestone}`)) {
        NotificationService.notifyGoalAchieved('duration', milestone);
        setMilestonesReached(prev => new Set(prev).add(`duration-${milestone}`));
      }
    });

    // Verificar velocidade alta (> 10 km/h é considerado corrida)
    if (speed > 10 && !milestonesReached.has('speed-warning')) {
      NotificationService.notifySpeedWarning(speed);
      setMilestonesReached(prev => new Set(prev).add('speed-warning'));
    }

    // Verificar pausa (velocidade muito baixa por período prolongado)
    if (speed < 0.5 && duration > 300 && !milestonesReached.has('pause-detected')) {
      NotificationService.notifyPauseDetected();
      setMilestonesReached(prev => new Set(prev).add('pause-detected'));
    }

    // Verificar bateria baixa
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        if (battery.level < 0.2 && !milestonesReached.has('low-battery')) {
          NotificationService.notifyLowBattery();
          setMilestonesReached(prev => new Set(prev).add('low-battery'));
        }
      });
    }
  }, [distance, duration, speed, milestonesReached]);

  useEffect(() => {
    const startTracking = async () => {
      try {
        if (!geolocationService.isAvailable()) {
          setError('Geolocalização não disponível neste navegador');
          return;
        }

        const user = auth.currentUser;
        if (!user) {
          setError('Usuário não autenticado');
          return;
        }

        const initialPosition = await geolocationService.getCurrentPosition();
        setCurrentPosition(initialPosition);

        const walkId = await DatabaseService.createWalk({
          userId: user.uid,
          startTime: new Date(),
          duration: 0,
          distance: 0,
          averageSpeed: 0,
          steps: 0,
          calories: 0,
          positions: [initialPosition],
          status: 'active',
        });
        setCurrentWalkId(walkId);
        console.log('Caminhada iniciada com ID:', walkId);

        const contacts = await DatabaseService.getEmergencyContacts(user.uid);
        
        NotificationService.notifyWalkStarted(contacts.length);

        geolocationService.startTracking(
          (position) => {
            setCurrentPosition(position);
            setPositions(prev => [...prev, position]);
          },
          async (stats) => {
            setDuration(stats.duration);
            setDistance(stats.distance);
            setSpeed(stats.speed);
            const estimatedSteps = geolocationService.getEstimatedSteps();
            const estimatedCalories = geolocationService.getEstimatedCalories();
            setSteps(estimatedSteps);
            setCalories(estimatedCalories);
            setPositions(stats.positions);

            const now = Date.now();
            if (walkId && (now - lastDbUpdate) > 30000) {
              setLastDbUpdate(now);
              try {
                await DatabaseService.updateWalk(walkId, {
                  duration: stats.duration,
                  distance: stats.distance,
                  averageSpeed: stats.speed,
                  steps: estimatedSteps,
                  calories: estimatedCalories,
                  positions: stats.positions,
                });
              } catch (error) {
                console.error('Erro ao atualizar caminhada:', error);
                // Em caso de erro, adicionar à fila offline
                LocalStorageService.addToOfflineQueue({
                  type: 'update_walk',
                  data: {
                    walkId,
                    updates: {
                      duration: stats.duration,
                      distance: stats.distance,
                      averageSpeed: stats.speed,
                      steps: estimatedSteps,
                      calories: estimatedCalories,
                      positions: stats.positions,
                    }
                  }
                });
              }
            }
          }
        );

        setIsTracking(true);
      } catch (err: any) {
        setError(err.message || 'Erro ao iniciar rastreamento');
        console.error('Erro ao iniciar rastreamento:', err);
      }
    };

    startTracking();

    return () => {
      geolocationService.stopTracking();
    };
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleEmergency = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        toast.error('Usuário não autenticado');
        return;
      }

      const contacts = await DatabaseService.getEmergencyContacts(user.uid);
      if (contacts.length === 0) {
        toast.error('Nenhum contato de emergência cadastrado');
        return;
      }

      const location = currentPosition
        ? `${currentPosition.latitude.toFixed(6)}, ${currentPosition.longitude.toFixed(6)}`
        : 'Localização não disponível';

      NotificationService.notifyEmergency(
        `Alerta de emergência ativado! Localização: ${location}`
      );

      toast.success(`Alerta enviado para ${contacts.length} contatos!`);
      
      if ('vibrate' in navigator) {
        navigator.vibrate([500, 250, 500, 250, 500]);
      }
    } catch (error) {
      console.error('Erro ao enviar alerta de emergência:', error);
      toast.error('Erro ao enviar alerta');
    }
  };

  const handleFinish = async () => {
    if (!currentWalkId) {
      setShowFinishDialog(false);
      onFinish();
      return;
    }

    setIsSaving(true);
    try {
      const finalStats = geolocationService.stopTracking();
      
      try {
        await DatabaseService.finishWalk(currentWalkId, finalStats);
        // Limpar dados locais após salvar com sucesso
        LocalStorageService.clearCurrentWalk();
      } catch (dbError) {
        console.error('Erro ao salvar no banco:', dbError);
        // Salvar localmente para sincronizar depois
        LocalStorageService.addToOfflineQueue({
          type: 'update_walk',
          data: {
            walkId: currentWalkId,
            updates: {
              endTime: new Date(),
              duration: finalStats.duration,
              distance: finalStats.distance,
              averageSpeed: finalStats.speed,
              steps: geolocationService.getEstimatedSteps(),
              calories: geolocationService.getEstimatedCalories(),
              positions: finalStats.positions,
              status: 'completed',
            }
          }
        });
        toast.warning('Caminhada salva localmente. Será sincronizada quando online.');
      }
      
      NotificationService.notifyWalkEnded(finalStats.distance, finalStats.duration);
      
      console.log('Caminhada salva com sucesso! ID:', currentWalkId);
      toast.success('Caminhada finalizada com sucesso!');
      setShowFinishDialog(false);
      onFinish();
    } catch (error) {
      console.error('Erro ao salvar caminhada:', error);
      setError('Erro ao salvar caminhada');
      toast.error('Erro ao finalizar caminhada');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="relative h-screen w-full bg-[#0F0F0F] overflow-hidden">
      {/* Map Background - Real Map */}
      <div className="absolute inset-0 w-full h-full">
        <TrackingMap 
          currentPosition={currentPosition}
          positions={positions}
          className=""
        />
      </div>

      {/* Back Button */}
      <button
        onClick={() => setShowFinishDialog(true)}
        className="absolute top-5 left-5 z-50 w-10 h-10 bg-[#181818]/90 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-[#1F1F1F] transition-colors"
      >
        <ArrowLeft className="w-5 h-5 text-white" />
      </button>

      {/* Error Alert */}
      {error && (
        <div className="absolute top-5 left-16 right-5 z-50 bg-red-500/10 border border-red-500/50 text-red-500 px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* Top Overlay */}
      <div className="absolute top-0 left-0 right-0 p-5 bg-gradient-to-b from-[#0F0F0F] to-transparent">
        <SafeCard className="backdrop-blur-md bg-[#181818]/90">
          <div className="flex items-center justify-around">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-[#60A5FA]" />
                <p className="text-[#A1A1A1] text-[12px]">Tempo</p>
              </div>
              <p className="text-white">{formatTime(duration)}</p>
            </div>
            
            <div className="w-px h-10 bg-[rgba(255,255,255,0.1)]"></div>
            
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <Navigation className="w-4 h-4 text-[#4ADE80]" />
                <p className="text-[#A1A1A1] text-[12px]">Distância</p>
              </div>
              <p className="text-white">{(distance / 1000).toFixed(2)} km</p>
            </div>
            
            <div className="w-px h-10 bg-[rgba(255,255,255,0.1)]"></div>
            
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <MapPin className="w-4 h-4 text-[#F59E0B]" />
                <p className="text-[#A1A1A1] text-[12px]">Status</p>
              </div>
              <p className="text-white text-[12px]">{isTracking ? 'Rastreando' : 'Aguardando'}</p>
            </div>
          </div>
        </SafeCard>
      </div>

      {/* Bottom Sheet */}
      <div className="absolute bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-[#0F0F0F] via-[#0F0F0F] to-transparent pt-20">
        <SafeCard className="mb-4 backdrop-blur-md bg-[#181818]/90">
          <h3 className="text-white mb-3">Estatísticas</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[#A1A1A1] text-[12px] mb-1">Velocidade média</p>
              <p className="text-white">{speed.toFixed(1)} km/h</p>
            </div>
            <div>
              <p className="text-[#A1A1A1] text-[12px] mb-1">Passos</p>
              <p className="text-white">{steps.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[#A1A1A1] text-[12px] mb-1">Calorias</p>
              <p className="text-white">{calories} kcal</p>
            </div>
            <div>
              <p className="text-[#A1A1A1] text-[12px] mb-1">Precisão GPS</p>
              <p className="text-white">{currentPosition ? `${Math.round(currentPosition.accuracy)}m` : '--'}</p>
            </div>
          </div>
          {currentPosition && (
            <div className="mt-3 pt-3 border-t border-[rgba(255,255,255,0.06)]">
              <p className="text-[#A1A1A1] text-[12px] mb-1">Localização atual</p>
              <p className="text-white text-[11px] font-mono">
                {currentPosition.latitude.toFixed(6)}, {currentPosition.longitude.toFixed(6)}
              </p>
            </div>
          )}
        </SafeCard>
      </div>

      {/* Stop Button */}
      <div className="absolute bottom-24 right-5">
        <FAB
          icon={<Square className="w-6 h-6 text-black fill-black" />}
          onClick={() => setShowFinishDialog(true)}
        />
      </div>

      {/* Emergency Button */}
      <div className="absolute bottom-24 left-5">
        <button
          onClick={handleEmergency}
          className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center shadow-lg transition-all hover:scale-110"
          aria-label="Botão de emergência"
        >
          <AlertTriangle className="w-7 h-7 text-white" />
        </button>
      </div>

      {/* Finish Dialog */}
      <Dialog open={showFinishDialog} onOpenChange={setShowFinishDialog}>
        <DialogContent className="bg-[#181818] border-[rgba(255,255,255,0.06)] text-white max-w-sm">
          <DialogHeader>
            <DialogTitle>Finalizar Caminhada?</DialogTitle>
            <DialogDescription className="text-[#A1A1A1] text-[14px]">
              Sua caminhada será salva no histórico e seus contatos de confiança serão notificados.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="p-4 bg-[#121212] rounded-lg">
              <div className="flex items-center justify-between text-[14px] mb-2">
                <span className="text-[#A1A1A1]">Duração:</span>
                <span className="text-white">{formatTime(duration)}</span>
              </div>
              <div className="flex items-center justify-between text-[14px] mb-2">
                <span className="text-[#A1A1A1]">Distância:</span>
                <span className="text-white">{(distance / 1000).toFixed(2)} km</span>
              </div>
              <div className="flex items-center justify-between text-[14px] mb-2">
                <span className="text-[#A1A1A1]">Passos:</span>
                <span className="text-white">{steps.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between text-[14px]">
                <span className="text-[#A1A1A1]">Velocidade média:</span>
                <span className="text-white">{speed.toFixed(1)} km/h</span>
              </div>
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <SafeButton
              variant="secondary"
              onClick={() => setShowFinishDialog(false)}
              className="flex-1"
            >
              Continuar
            </SafeButton>
            <SafeButton
              onClick={handleFinish}
              className="flex-1"
            >
              Finalizar
            </SafeButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
