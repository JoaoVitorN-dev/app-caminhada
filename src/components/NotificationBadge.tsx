import React, { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { NotificationService } from '../services/notificationService';

interface NotificationBadgeProps {
  onClick: () => void;
}

export function NotificationBadge({ onClick }: NotificationBadgeProps) {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    // Carregar contagem inicial
    updateCount();

    // Atualizar a cada 10 segundos
    const interval = setInterval(updateCount, 10000);

    return () => clearInterval(interval);
  }, []);

  const updateCount = () => {
    const count = NotificationService.getUnreadCount();
    setUnreadCount(count);
  };

  return (
    <button
      onClick={onClick}
      className="relative p-2 hover:bg-[#1F1F1F] rounded-lg transition-colors"
    >
      <Bell className="w-6 h-6 text-white" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );
}
