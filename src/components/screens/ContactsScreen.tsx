import React, { useState, useEffect } from 'react';
import { Plus, UserPlus } from 'lucide-react';
import { SafeCard } from '../SafeCard';
import { SafeButton } from '../SafeButton';
import { SafeInput } from '../SafeInput';
import { ContactItem } from '../ContactItem';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { DatabaseService, EmergencyContact } from '../../services/databaseService';
import { NotificationService } from '../../services/notificationService';
import { LocalStorageService } from '../../services/localStorageService';
import { auth } from '../../services/firebase';
import { toast } from 'sonner';

interface ContactsScreenProps {
  onBack: () => void;
}

export function ContactsScreen({ onBack }: ContactsScreenProps) {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [newContact, setNewContact] = useState({
    name: '',
    phone: '',
    email: '',
    relationship: '',
  });

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    try {
      // Carregar do cache local primeiro
      const cachedContacts = LocalStorageService.getContacts();
      if (cachedContacts.length > 0) {
        setContacts(cachedContacts);
      }

      const user = auth.currentUser;
      if (!user) return;

      // Tentar carregar do servidor
      try {
        const contactsData = await DatabaseService.getEmergencyContacts(user.uid);
        setContacts(contactsData);
        // Atualizar cache local
        LocalStorageService.saveContacts(contactsData);
      } catch (error) {
        console.error('Erro ao carregar contatos do servidor:', error);
        if (cachedContacts.length === 0) {
          toast.error('Erro ao carregar contatos');
        } else {
          toast.warning('Mostrando contatos salvos localmente');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddContact = async () => {
    if (!newContact.name || !newContact.phone) {
      toast.error('Nome e telefone são obrigatórios');
      return;
    }

    setSaving(true);
    try {
      const user = auth.currentUser;
      if (!user) {
        toast.error('Usuário não autenticado');
        return;
      }

      const contactData = {
        userId: user.uid,
        name: newContact.name,
        phone: newContact.phone,
        email: newContact.email,
        relationship: newContact.relationship,
      };

      try {
        const contactId = await DatabaseService.addEmergencyContact(contactData);
        const savedContact = { ...contactData, id: contactId };
        LocalStorageService.addContact(savedContact);
      } catch (error) {
        console.error('Erro ao salvar no servidor:', error);
        // Salvar localmente e adicionar à fila offline
        const tempContact = { ...contactData, id: `temp_${Date.now()}` };
        LocalStorageService.addContact(tempContact);
        LocalStorageService.addToOfflineQueue({
          type: 'add_contact',
          data: contactData
        });
        toast.warning('Contato salvo localmente. Será sincronizado quando online.');
      }

      NotificationService.notifyContactAdded(newContact.name);
      toast.success('Contato adicionado com sucesso');
      
      setNewContact({ name: '', phone: '', email: '', relationship: '' });
      setShowAddDialog(false);
      loadContacts();
    } catch (error) {
      toast.error('Erro ao adicionar contato');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteContact = async (contactId: string, contactName: string) => {
    try {
      try {
        await DatabaseService.deleteEmergencyContact(contactId);
      } catch (error) {
        console.error('Erro ao deletar do servidor:', error);
        LocalStorageService.addToOfflineQueue({
          type: 'delete_contact',
          data: { contactId }
        });
      }
      
      LocalStorageService.removeContact(contactId);
      toast.success(`${contactName} removido`);
      loadContacts();
    } catch (error) {
      toast.error('Erro ao remover contato');
    }
  };

  const handleShare = (contact: EmergencyContact) => {
    if (navigator.share) {
      navigator.share({
        title: 'SafeWalk - Compartilhar Localização',
        text: `Olá ${contact.name}, estou usando o SafeWalk para rastrear minhas caminhadas. Você está cadastrado como meu contato de emergência.`,
      }).catch(() => toast.error('Erro ao compartilhar'));
    } else {
      toast.info('Compartilhamento não disponível');
    }
  };

  const handleCall = (phone: string) => {
    window.location.href = `tel:${phone}`;
  };

  const getAvatarColor = (index: number) => {
    const colors = ['#60A5FA', '#F472B6', '#A78BFA', '#34D399', '#FBBF24', '#FB923C'];
    return colors[index % colors.length];
  };

  return (
    <div className="min-h-screen bg-[#0F0F0F]">
      <div className="px-5 py-6 space-y-6">
        <SafeCard onClick={() => setShowAddDialog(true)} className="bg-gradient-to-br from-[#60A5FA] to-[#3B82F6] cursor-pointer hover:shadow-[0_8px_24px_rgba(96,165,250,0.3)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-white text-xl font-semibold mb-1">Adicionar Contato</h2>
              <p className="text-white/70 text-sm">Novo contato de emergência</p>
            </div>
            <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center">
              <Plus className="w-7 h-7 text-white" />
            </div>
          </div>
        </SafeCard>

        <SafeCard>
          {loading ? (
            <div className="text-center py-8">
              <p className="text-[#A1A1A1]">Carregando...</p>
            </div>
          ) : contacts.length === 0 ? (
            <div className="text-center py-8">
              <UserPlus className="w-12 h-12 text-[#A1A1A1] mx-auto mb-3" />
              <p className="text-[#A1A1A1]">Nenhum contato cadastrado</p>
              <p className="text-[#A1A1A1] text-sm mt-1">
                Adicione seus contatos de emergência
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
                  onShare={() => handleShare(contact)}
                  onCall={() => handleCall(contact.phone)}
                  onDelete={() => handleDeleteContact(contact.id!, contact.name)}
                />
              ))}
            </div>
          )}
        </SafeCard>
      </div>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="bg-[#181818] border-[rgba(255,255,255,0.06)]">
          <DialogHeader>
            <DialogTitle className="text-white">Adicionar Contato</DialogTitle>
            <DialogDescription className="text-[#A1A1A1]">
              Adicione um novo contato de emergência
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <SafeInput
              placeholder="Nome completo"
              value={newContact.name}
              onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
            />
            
            <SafeInput
              type="tel"
              placeholder="Telefone"
              value={newContact.phone}
              onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
            />
            
            <SafeInput
              type="email"
              placeholder="Email (opcional)"
              value={newContact.email}
              onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
            />
            
            <SafeInput
              placeholder="Relacionamento (opcional)"
              value={newContact.relationship}
              onChange={(e) => setNewContact({ ...newContact, relationship: e.target.value })}
            />
          </div>

          <DialogFooter>
            <SafeButton
              variant="secondary"
              onClick={() => setShowAddDialog(false)}
              disabled={saving}
            >
              Cancelar
            </SafeButton>
            <SafeButton onClick={handleAddContact} disabled={saving}>
              {saving ? 'Salvando...' : 'Adicionar'}
            </SafeButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
