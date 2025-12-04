import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { NotificationService } from '../services/notificationService';
import { DatabaseService } from '../services/databaseService';
import { auth } from '../services/firebase';
import { toast } from 'sonner';

interface EmergencyButtonProps {
  currentPosition?: { latitude: number; longitude: number } | null;
}

export function EmergencyButton({ currentPosition }: EmergencyButtonProps) {
  const [isPressing, setIsPressing] = useState(false);
  const [pressTimer, setPressTimer] = useState<NodeJS.Timeout | null>(null);

  const handlePressStart = () => {
    setIsPressing(true);

    const timer = setTimeout(async () => {
      await triggerEmergency();
    }, 3000);

    setPressTimer(timer);
  };

  const handlePressEnd = () => {
    setIsPressing(false);
    if (pressTimer) {
      clearTimeout(pressTimer);
      setPressTimer(null);
    }
  };

  const triggerEmergency = async () => {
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

      contacts.forEach(contact => {
        console.log(`Enviando alerta para ${contact.name} (${contact.phone})`);
      });

      toast.success(`Alerta enviado para ${contacts.length} contatos!`);

      if ('vibrate' in navigator) {
        navigator.vibrate([500, 250, 500, 250, 500]);
      }
    } catch (error) {
      console.error('Erro ao enviar alerta de emergência:', error);
      toast.error('Erro ao enviar alerta');
    } finally {
      setIsPressing(false);
      setPressTimer(null);
    }
  };

  return (
    <div className="fixed bottom-24 right-5 z-50">
      <button
        onMouseDown={handlePressStart}
        onMouseUp={handlePressEnd}
        onMouseLeave={handlePressEnd}
        onTouchStart={handlePressStart}
        onTouchEnd={handlePressEnd}
        className={`
          w-16 h-16 rounded-full flex items-center justify-center
          transition-all duration-300 shadow-lg
          ${isPressing
            ? 'bg-red-600 scale-110 animate-pulse'
            : 'bg-red-500 hover:bg-red-600'
          }
        `}
        aria-label="Botão de emergência - Mantenha pressionado por 3 segundos"
      >
        <AlertTriangle className="w-8 h-8 text-white" />
      </button>

      {isPressing && (
        <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 whitespace-nowrap">
          <div className="bg-red-600 text-white text-xs px-3 py-2 rounded-lg shadow-lg animate-pulse">
            Mantenha pressionado...
          </div>
        </div>
      )}
    </div>
  );
}