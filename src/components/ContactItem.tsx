import React from 'react';
import { Share2, Phone, Trash2 } from 'lucide-react';
import { Avatar, AvatarFallback } from './ui/avatar';

interface ContactItemProps {
  name: string;
  email: string;
  avatarColor: string;
  onShare?: () => void;
  onCall?: () => void;
  onDelete?: () => void;
}

export function ContactItem({ name, email, avatarColor, onShare, onCall, onDelete }: ContactItemProps) {
  const initials = name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="flex items-center gap-3 py-3">
      <Avatar className="w-9 h-9" style={{ backgroundColor: avatarColor }}>
        <AvatarFallback className="text-white" style={{ backgroundColor: avatarColor }}>
          {initials}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <p className="text-white">{name}</p>
        <p className="text-[#A1A1A1] text-[12px]">{email}</p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={onShare}
          className="p-2 hover:bg-[#1F1F1F] rounded-lg transition-colors"
        >
          <Share2 className="w-5 h-5 text-[#60A5FA]" />
        </button>
        <button
          onClick={onCall}
          className="p-2 hover:bg-[#1F1F1F] rounded-lg transition-colors"
        >
          <Phone className="w-5 h-5 text-[#60A5FA]" />
        </button>
        {onDelete && (
          <button
            onClick={onDelete}
            className="p-2 hover:bg-[#1F1F1F] rounded-lg transition-colors"
          >
            <Trash2 className="w-5 h-5 text-red-400 hover:text-red-300" />
          </button>
        )}
      </div>
    </div>
  );
}