import React, { useEffect, useState } from 'react';
import { LogIn, UserPlus, X } from 'lucide-react';
import type { AuthUser, Lang } from '../types/quiz';
import { translate, type I18nKey } from '../i18n';
import { loginUser, registerUser, setAuthToken } from '../utils/api';
import { sfx } from '../utils/sound';
import { CtaButton, Plate } from './DesignSystem';

const AUTH_ERROR_KEYS = new Set<string>([
  'errors.auth.invalidCredentials',
  'errors.auth.loginTaken',
  'errors.auth.invalidInput',
  'errors.auth.unauthorized',
  'errors.auth.network',
]);

export default function AuthModal({
  lang,
  initialMode = 'login',
  onClose,
  onSuccess,
}: {
  lang: Lang;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: AuthUser) => void;
}) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const tr = (key: I18nKey, params?: Record<string, string | number>) =>
    translate(lang, key, params);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sfx.click();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLogin = login.trim();
    if (!/^[a-zA-Z0-9._-]{3,32}$/.test(cleanLogin) || password.length < 4) {
      setErrorKey('errors.auth.invalidInput');
      return;
    }

    setSubmitting(true);
    setErrorKey(null);
    try {
      const res =
        mode === 'register'
          ? await registerUser(cleanLogin, password)
          : await loginUser(cleanLogin, password);
      setAuthToken(res.token);
      sfx.correct();
      onSuccess(res.user);
    } catch (err) {
      const code = err instanceof Error ? err.message : 'errors.auth.network';
      setErrorKey(AUTH_ERROR_KEYS.has(code) ? code : 'errors.auth.network');
      sfx.wrong();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2B2B]/60 px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sfx.click();
          onClose();
        }
      }}
    >
      <Plate className="w-full max-w-md bg-[#FFFDF7] p-5 sm:p-6 space-y-4 animate-qv-pop">
        <div className="flex items-start justify-between gap-3">
          <h2
            id="auth-modal-title"
            className="font-display font-black uppercase text-xl sm:text-2xl text-[#2B2B2B] leading-tight"
          >
            {mode === 'login' ? tr('auth.loginTitle') : tr('auth.registerTitle')}
          </h2>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onClose();
            }}
            aria-label={tr('auth.closeAria')}
            title={tr('auth.closeAria')}
            className="qv-btn w-9 h-9 bg-[#F4EBD8] text-[#2B2B2B] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4 stroke-[2.8]" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => {
              sfx.click();
              setMode('login');
              setErrorKey(null);
            }}
            className={`qv-btn px-3 py-2 font-display font-black uppercase text-xs flex items-center justify-center gap-1.5 ${
              mode === 'login' ? 'bg-[#2B2B2B] text-[#F2C94C]' : 'bg-[#F4EBD8] text-[#2B2B2B]'
            }`}
          >
            <LogIn className="w-3.5 h-3.5 stroke-[2.6]" />
            <span>{tr('auth.tabLogin')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              sfx.click();
              setMode('register');
              setErrorKey(null);
            }}
            className={`qv-btn px-3 py-2 font-display font-black uppercase text-xs flex items-center justify-center gap-1.5 ${
              mode === 'register' ? 'bg-[#2B2B2B] text-[#F2C94C]' : 'bg-[#F4EBD8] text-[#2B2B2B]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5 stroke-[2.6]" />
            <span>{tr('auth.tabRegister')}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          <div className="space-y-1">
            <label htmlFor="auth-login-input" className="block text-xs font-display font-black uppercase text-[#2B2B2B]">
              {tr('auth.loginLabel')}
            </label>
            <input
              id="auth-login-input"
              name="login"
              type="text"
              autoComplete="username"
              value={login}
              maxLength={32}
              onChange={(e) => setLogin(e.target.value)}
              placeholder={tr('auth.loginPlaceholder')}
              className="w-full px-3.5 py-2.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] font-display font-bold text-sm text-[#2B2B2B] focus:outline-none focus:bg-[#FFFDF7]"
              autoFocus
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="auth-password-input" className="block text-xs font-display font-black uppercase text-[#2B2B2B]">
              {tr('auth.passwordLabel')}
            </label>
            <input
              id="auth-password-input"
              name="password"
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              value={password}
              maxLength={100}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tr('auth.passwordPlaceholder')}
              className="w-full px-3.5 py-2.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] font-display font-bold text-sm text-[#2B2B2B] focus:outline-none focus:bg-[#FFFDF7]"
            />
          </div>

          <p className="text-[11px] font-medium text-[#2B2B2B]/75 leading-snug">
            {tr('auth.hintRules')}
          </p>

          {errorKey && (
            <div
              role="alert"
              className="border-2 border-[#2B2B2B] bg-[#D96B43] text-[#FFFDF7] px-3 py-2 text-xs font-display font-bold"
            >
              {tr(errorKey as I18nKey)}
            </div>
          )}

          <div className="pt-1 flex gap-2.5">
            <CtaButton
              type="submit"
              variant="mustard"
              showArrow
              disabled={submitting}
              className="flex-1 text-sm py-3"
            >
              {submitting
                ? tr('common.loading')
                : mode === 'login'
                  ? tr('auth.submitLogin')
                  : tr('auth.submitRegister')}
            </CtaButton>
          </div>
        </form>
      </Plate>
    </div>
  );
}
