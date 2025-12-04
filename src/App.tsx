import React, { useState, useEffect } from 'react';
import { Home, MapPin, Users, History, LogOut, Shield, Bell } from 'lucide-react';
import { LoginScreen } from './components/screens/LoginScreen';
import { HomeScreen } from './components/screens/HomeScreen';
import { TrackScreen } from './components/screens/TrackScreen';
import { ContactsScreen } from './components/screens/ContactsScreen';
import { HistoryScreen } from './components/screens/HistoryScreen';
import { NotificationsScreen } from './components/screens/NotificationsScreen';
import { AppHeader } from './components/AppHeader';
import { SyncStatus } from './components/SyncStatus';
import { Sheet, SheetContent, SheetTrigger } from './components/ui/sheet';
import { auth } from './services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { SyncService } from './services/syncService';
import { toast } from 'sonner';

type Screen = 'login' | 'home' | 'track' | 'contacts' | 'history' | 'notifications';

function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('login');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Iniciar serviço de sincronização automática
    SyncService.startAutoSync();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsAuthenticated(true);
        if (currentScreen === 'login') {
          setCurrentScreen('home');
        }
        // Tentar sincronizar dados ao autenticar
        SyncService.syncOfflineData();
      } else {
        setIsAuthenticated(false);
        setCurrentScreen('login');
      }
      setLoading(false);
    });

    return () => {
      unsubscribe();
      SyncService.stopAutoSync();
    };
  }, []);

  const handleLogout = async () => {
    try {
      await auth.signOut();
      setIsSheetOpen(false);
      setCurrentScreen('login');
      toast.success('Logout realizado com sucesso');
    } catch (error) {
      toast.error('Erro ao fazer logout');
    }
  };

  const handleLogin = () => {
    setCurrentScreen('home');
  };

  const navigateTo = (screen: Screen) => {
    setCurrentScreen(screen);
    setIsSheetOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0F0F0F] flex items-center justify-center">
        <div className="w-16 h-16 bg-[#4ADE80] rounded-full flex items-center justify-center">
          <Shield className="w-8 h-8 text-black" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const renderScreen = () => {
    switch (currentScreen) {
      case 'home':
        return (
          <HomeScreen 
            onStartWalk={() => setCurrentScreen('track')} 
            onNavigateContacts={() => setCurrentScreen('contacts')}
            onNavigateHistory={() => setCurrentScreen('history')}
            onMenuClick={() => setIsSheetOpen(true)}
          />
        );
      case 'track':
        return <TrackScreen onFinish={() => setCurrentScreen('home')} />;
      case 'contacts':
        return <ContactsScreen onBack={() => setCurrentScreen('home')} />;
      case 'history':
        return <HistoryScreen onBack={() => setCurrentScreen('home')} />;
      case 'notifications':
        return <NotificationsScreen onBack={() => setCurrentScreen('home')} />;
      default:
        return (
          <HomeScreen 
            onStartWalk={() => setCurrentScreen('track')} 
            onNavigateContacts={() => setCurrentScreen('contacts')}
            onNavigateHistory={() => setCurrentScreen('history')}
            onMenuClick={() => setIsSheetOpen(true)}
          />
        );
    }
  };

  const getHeaderTitle = () => {
    switch (currentScreen) {
      case 'contacts':
        return 'Contatos de Emergência';
      case 'history':
        return 'Histórico';
      case 'notifications':
        return 'Notificações';
      default:
        return '';
    }
  };

  const menuItems = [
    { icon: Home, label: 'Início', screen: 'home' as Screen },
    { icon: MapPin, label: 'Rastrear', screen: 'track' as Screen },
    { icon: Users, label: 'Contatos', screen: 'contacts' as Screen },
    { icon: History, label: 'Histórico', screen: 'history' as Screen },
    { icon: Bell, label: 'Notificações', screen: 'notifications' as Screen },
  ];

  return (
    <div className="min-h-screen bg-[#0F0F0F]">
      {/* Sync Status Indicator */}
      {isAuthenticated && <SyncStatus />}
      
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetTrigger asChild>
          <div className="hidden" />
        </SheetTrigger>
        
        {currentScreen !== 'track' && (
          <AppHeader
            title={getHeaderTitle()}
            showBack={currentScreen !== 'home'}
            onBack={() => setCurrentScreen('home')}
            onMenuClick={() => setIsSheetOpen(true)}
            showAvatar={currentScreen === 'home'}
            onNotificationClick={currentScreen === 'home' ? () => setCurrentScreen('notifications') : undefined}
          />
        )}

        <SheetContent side="left" className="w-[280px] bg-[#181818] border-r border-[rgba(255,255,255,0.06)] p-0">
          <div className="flex flex-col h-full">
            <div className="p-6 border-b border-[rgba(255,255,255,0.06)]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-[#4ADE80] rounded-full flex items-center justify-center">
                  <Shield className="w-6 h-6 text-black" />
                </div>
                <div>
                  <h2 className="text-white font-semibold">SafeWalk</h2>
                  <p className="text-[#A1A1A1] text-sm">{auth.currentUser?.email}</p>
                </div>
              </div>
            </div>

            <nav className="flex-1 p-4">
              {menuItems.map((item) => (
                <button
                  key={item.screen}
                  onClick={() => navigateTo(item.screen)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors ${
                    currentScreen === item.screen
                      ? 'bg-[#4ADE80] text-black'
                      : 'text-[#A1A1A1] hover:bg-[#1F1F1F] hover:text-white'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            <div className="p-4 border-t border-[rgba(255,255,255,0.06)]">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-400 hover:bg-[#1F1F1F] transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span>Sair</span>
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <main>
        {renderScreen()}
      </main>
    </div>
  );
}

export default App;
