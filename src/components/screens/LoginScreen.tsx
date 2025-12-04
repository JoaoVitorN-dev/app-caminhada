import React, { useState } from 'react';
import { Shield } from 'lucide-react';
import { SafeButton } from '../SafeButton';
import { SafeInput } from '../SafeInput';
import { SafeCard } from '../SafeCard';
import { AuthService } from '../../services/authService';

interface LoginScreenProps {
  onLogin: () => void;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegistering) {
        await AuthService.register(email, password);
      } else {
        await AuthService.login(email, password);
      }
      onLogin();
    } catch (err: any) {
      setError(err.message || 'Erro ao autenticar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F0F0F] flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-12">
          <div className="w-20 h-20 bg-[#4ADE80] rounded-full flex items-center justify-center mb-4 shadow-[0_8px_24px_rgba(74,222,128,0.3)]">
            <Shield className="w-10 h-10 text-black" />
          </div>
          <h1 className="text-white mb-2">SafeWalk</h1>
          <p className="text-[#A1A1A1] text-[14px] text-center">
            Seu acompanhante de segurança
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mb-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-500 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <SafeInput
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <SafeInput
            type="password"
            placeholder="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <SafeButton type="submit" className="w-full mt-6" disabled={loading}>
            {loading ? 'Carregando...' : isRegistering ? 'Criar Conta' : 'Entrar'}
          </SafeButton>
        </form>

        <button
          type="button"
          onClick={() => {
            setIsRegistering(!isRegistering);
            setError('');
          }}
          className="w-full text-[#60A5FA] text-center mb-8 hover:text-[#4ADE80] transition-colors"
        >
          {isRegistering ? 'Já tenho conta' : 'Criar conta'}
        </button>

        <SafeCard className="p-5">
          <h3 className="text-white mb-2">Por que usar SafeWalk?</h3>
          <ul className="space-y-2 text-[14px] text-[#A1A1A1]">
            <li className="flex items-start gap-2">
              <span className="text-[#4ADE80] mt-0.5">✓</span>
              <span>Compartilhe sua localização com contatos de confiança</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#4ADE80] mt-0.5">✓</span>
              <span>Rastreamento em tempo real durante caminhadas</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#4ADE80] mt-0.5">✓</span>
              <span>Alertas automáticos em paradas inesperadas</span>
            </li>
          </ul>
        </SafeCard>
      </div>
    </div>
  );
}