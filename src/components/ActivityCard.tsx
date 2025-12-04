import React from 'react';
import { MapPin, Clock } from 'lucide-react';
import { SafeCard } from './SafeCard';

interface ActivityCardProps {
  date: string;
  distance: string;
  duration: string;
  startLocation: string;
  endLocation: string;
  onViewRoute?: () => void;
}

export function ActivityCard({
  date,
  distance,
  duration,
  startLocation,
  endLocation,
  onViewRoute
}: ActivityCardProps) {
  return (
    <SafeCard className="mb-3">
      <div className="flex justify-between items-start mb-3">
        <div>
          <p className="text-white mb-1">{date}</p>
          <div className="flex items-center gap-4 text-[12px] text-[#A1A1A1]">
            <span>{distance}</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {duration}
            </span>
          </div>
        </div>
        <button
          onClick={onViewRoute}
          className="text-[#60A5FA] text-[14px] hover:text-[#4ADE80] transition-colors"
        >
          Ver rota
        </button>
      </div>

      <div className="space-y-2 text-[12px]">
        <div className="flex items-start gap-2 text-[#A1A1A1]">
          <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0" />
          <span>{startLocation}</span>
        </div>
        <div className="flex items-start gap-2 text-[#A1A1A1]">
          <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0 text-[#4ADE80]" />
          <span>{endLocation}</span>
        </div>
      </div>
    </SafeCard>
  );
}