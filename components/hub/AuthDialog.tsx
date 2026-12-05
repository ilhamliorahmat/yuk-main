'use client';

import React, { useState } from 'react';
import { KeyRound, UserPlus, UserRound, X } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
  defaultNickname?: string;
}

export function AuthDialog({ open, onClose, defaultNickname = '' }: AuthDialogProps) {
  const {
    user,
    profile,
    authBusy,
    authError,
    signInAsGuest,
    signInWithCredentials,
    registerAccount,
    updateNickname,
    signOut,
    clearAuthError,
  } = useAuth();

  const [mode, setMode] = useState<'guest' | 'login' | 'register'>('guest');
  const [nicknameDraft, setNicknameDraft] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [localMsg, setLocalMsg] = useState<string | null>(null);

  if (!open) return null;

  const nickname = nicknameDraft ?? (defaultNickname || profile?.displayName || '');

  const handleClose = () => {
    setNicknameDraft(null);
    setPassword('');
    setLocalMsg(null);
    clearAuthError();
    onClose();
  };

  const handleGuestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalMsg(null);
    clearAuthError();
    if (user) {
      const ok = await updateNickname(nickname);
      if (ok) {
        setLocalMsg('Nama panggilan berhasil diperbarui.');
        setTimeout(() => handleClose(), 450);
      }
      return;
    }
    const ok = await signInAsGuest(nickname);
    if (ok) {
      handleClose();
    }
  };

  const handleCredentialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalMsg(null);
    clearAuthError();
    if (mode === 'register') {
      const ok = await registerAccount(username, password, nickname.trim() || username.trim());
      if (ok) handleClose();
    } else {
      const ok = await signInWithCredentials(username, password);
      if (ok) handleClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#3D2C2E]/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-dialog-title"
    >
      <div className="w-full sm:max-w-md bg-[#F5EDF0] border border-[#886F68]/45 rounded-t-3xl sm:rounded-2xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="auth-dialog-title" className="font-display text-lg font-bold text-[#3D2C2E]">
              {user ? 'Profil Pemain' : 'Masuk ke Yuk Main'}
            </h2>
            <p className="text-xs text-[#424C55] mt-0.5">
              {user
                ? 'Ubah nama panggilanmu yang tampil di ruang permainan.'
                : 'Masuk cepat sebagai tamu atau gunakan akun permanen untuk menyimpan statistik.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup dialog akun"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#424C55] hover:text-[#3D2C2E] hover:bg-[#D1CCDC] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {(authError || localMsg) && (
          <div
            className={`rounded-xl px-4 py-3 text-xs leading-relaxed border ${
              authError
                ? 'bg-[#D1CCDC] border-[#9F1239]/50 text-[#9F1239] font-medium'
                : 'bg-[#D1CCDC] border-[#166534]/50 text-[#166534] font-medium'
            }`}
          >
            {authError || localMsg}
          </div>
        )}

        {!user && (
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#D1CCDC] border border-[#886F68]/40">
            <button
              type="button"
              onClick={() => {
                clearAuthError();
                setMode('guest');
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'guest'
                  ? 'bg-[#3D2C2E] text-[#F5EDF0]'
                  : 'text-[#424C55] hover:text-[#3D2C2E]'
              }`}
            >
              Tamu Cepat
            </button>
            <button
              type="button"
              onClick={() => {
                clearAuthError();
                setMode('login');
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#3D2C2E] text-[#F5EDF0]'
                  : 'text-[#424C55] hover:text-[#3D2C2E]'
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                clearAuthError();
                setMode('register');
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#3D2C2E] text-[#F5EDF0]'
                  : 'text-[#424C55] hover:text-[#3D2C2E]'
              }`}
            >
              Daftar Akun
            </button>
          </div>
        )}

        {(user || mode === 'guest') && (
          <form onSubmit={handleGuestSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="nickname-input"
                className="block text-xs font-semibold text-[#3D2C2E] mb-1.5"
              >
                Nama Panggilan
              </label>
              <div className="relative">
                <UserRound className="w-4 h-4 text-[#886F68] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="nickname-input"
                  type="text"
                  maxLength={40}
                  value={nickname}
                  onChange={(e) => setNicknameDraft(e.target.value)}
                  placeholder="Contoh: Detektif Budi"
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#D1CCDC]/60 border border-[#886F68]/50 text-sm text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authBusy || nickname.trim().length < 2}
              className="w-full min-h-[46px] rounded-xl bg-[#3D2C2E] hover:bg-[#424C55] text-[#F5EDF0] font-semibold text-sm transition-colors disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
            >
              {authBusy ? 'Memproses...' : user ? 'Simpan Nama Panggilan' : 'Masuk Sebagai Tamu'}
            </button>
          </form>
        )}

        {!user && (mode === 'login' || mode === 'register') && (
          <form onSubmit={handleCredentialSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="username-input"
                className="block text-xs font-semibold text-[#3D2C2E] mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <UserPlus className="w-4 h-4 text-[#886F68] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="username-input"
                  type="text"
                  maxLength={32}
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="contoh: budi_detektif"
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#D1CCDC]/60 border border-[#886F68]/50 text-sm text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="register-displayname-input"
                  className="block text-xs font-semibold text-[#3D2C2E] mb-1.5"
                >
                  Nama Tampilan
                </label>
                <input
                  id="register-displayname-input"
                  type="text"
                  maxLength={40}
                  value={nickname}
                  onChange={(e) => setNicknameDraft(e.target.value)}
                  placeholder="Nama yang tampil di meja"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#D1CCDC]/60 border border-[#886F68]/50 text-sm text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="password-input"
                className="block text-xs font-semibold text-[#3D2C2E] mb-1.5"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#886F68] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password-input"
                  type="password"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#D1CCDC]/60 border border-[#886F68]/50 text-sm text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authBusy || username.trim().length < 3 || password.length < 6}
              className="w-full min-h-[46px] rounded-xl bg-[#3D2C2E] hover:bg-[#424C55] text-[#F5EDF0] font-semibold text-sm transition-colors disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
            >
              {authBusy
                ? 'Memproses...'
                : mode === 'register'
                  ? 'Daftar & Masuk'
                  : 'Masuk dengan Akun'}
            </button>
          </form>
        )}

        {user && (
          <div className="pt-3 border-t border-[#886F68]/35 flex items-center justify-between gap-3 text-xs text-[#424C55]">
            <span className="truncate">
              {user.isAnonymous
                ? 'Status: Akun Tamu'
                : `Akun: @${user.username ?? user.displayName} · ${user.gamesPlayed} main · ${user.wins} menang`}
            </span>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                handleClose();
              }}
              className="min-h-[40px] px-3 rounded-lg text-[#9F1239] hover:bg-[#D1CCDC] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Keluar Akun
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
