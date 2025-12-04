import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, CloudOff, Cloud } from 'lucide-react';
import { SyncService } from '../services/syncService';

export function SyncStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Update pending count periodically
    const interval = setInterval(() => {
      setPendingCount(SyncService.getPendingSyncCount());
    }, 2000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  if (isOnline && pendingCount === 0) {
    return null; // Don't show when everything is synced
  }

  return (
    <div
      className={`fixed top-4 right-4 z-50 px-3 py-2 rounded-lg backdrop-blur-md flex items-center gap-2 text-sm ${
        isOnline
          ? 'bg-blue-500/10 border border-blue-500/30 text-blue-400'
          : 'bg-orange-500/10 border border-orange-500/30 text-orange-400'
      }`}
    >
      {isOnline ? (
        <>
          <Cloud className="w-4 h-4" />
          {pendingCount > 0 ? (
            <span>Sincronizando {pendingCount} item(s)...</span>
          ) : (
            <span>Sincronizado</span>
          )}
        </>
      ) : (
        <>
          <CloudOff className="w-4 h-4" />
          <span>Offline{pendingCount > 0 ? ` - ${pendingCount} pendente(s)` : ''}</span>
        </>
      )}
    </div>
  );
}
