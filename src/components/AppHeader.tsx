import React from 'react';
import { Menu, User, ArrowLeft } from 'lucide-react';
import { Avatar, AvatarFallback } from './ui/avatar';
import { NotificationBadge } from './NotificationBadge';

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  onMenuClick?: () => void;
  showAvatar?: boolean;
  onNotificationClick?: () => void;
}

export function AppHeader({
  title,
  showBack = false,
  onBack,
  onMenuClick,
  showAvatar = false,
  onNotificationClick
}: AppHeaderProps) {
  return (
    <header className="h-[72px] flex items-center justify-between px-5 backdrop-blur-lg bg-[#0F0F0F]/80 border-b border-[rgba(255,255,255,0.06)]">
      <button
        onClick={showBack ? onBack : onMenuClick}
        className="p-2 hover:bg-[#1F1F1F] rounded-lg transition-colors"
      >
        {showBack ? (
          <ArrowLeft className="w-6 h-6 text-white" />
        ) : (
          <Menu className="w-6 h-6 text-white" />
        )}
      </button>

      {title && (
        <h1 className="text-white">{title}</h1>
      )}

      <div className="flex items-center gap-2">
        {onNotificationClick && (
          <NotificationBadge onClick={onNotificationClick} />
        )}
        
        {showAvatar && (
          <Avatar className="w-9 h-9 bg-[#4ADE80]">
            <AvatarFallback className="bg-[#4ADE80]">
              <User className="w-5 h-5 text-black" />
            </AvatarFallback>
          </Avatar>
        )}

        {!showAvatar && !title && !onNotificationClick && <div className="w-10" />}
      </div>
    </header>
  );
}