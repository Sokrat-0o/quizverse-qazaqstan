import React from 'react';
import { Maximize2, Minimize2, Volume2, VolumeX, ArrowUpRight, LogIn, User } from 'lucide-react';
import type { Lang, ViewRoute } from '../types/quiz';
import { formatNumber, translate } from '../i18n';
import { sfx } from '../utils/sound';

export function BigTitle({
  line1,
  line2,
  size = 'hero',
}: {
  line1: string;
  line2?: string;
  size?: 'hero' | 'section';
}) {
  if (size === 'section') {
    return (
      <h2 className="font-display font-black uppercase text-[#FFFDF7] qv-title-shadow-sm text-2xl sm:text-4xl leading-none tracking-tight">
        {line1}
        {line2 ? <span className="block text-[#F2C94C] mt-1">{line2}</span> : null}
      </h2>
    );
  }
  return (
    <h1 className="font-display font-black uppercase text-[#FFFDF7] qv-title-shadow text-[clamp(2.15rem,7.6vw,5.4rem)] leading-[0.95] tracking-tight text-center select-none">
      <span className="block">{line1}</span>
      {line2 ? <span className="block text-[#F2C94C] mt-1">{line2}</span> : null}
    </h1>
  );
}

export function Plate({
  children,
  className = '',
  small = false,
}: {
  children: React.ReactNode;
  className?: string;
  small?: boolean;
}) {
  return (
    <div className={`${small ? 'qv-plate-sm' : 'qv-plate'} ${className}`}>
      {children}
    </div>
  );
}

export function CtaButton({
  children,
  onClick,
  variant = 'mustard',
  className = '',
  showArrow = false,
  disabled = false,
  type = 'button',
  dataStart,
  ariaLabel,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'mustard' | 'turquoise' | 'terracotta' | 'white' | 'ink' | 'grass';
  className?: string;
  showArrow?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
  dataStart?: boolean;
  ariaLabel?: string;
}) {
  const palette: Record<string, string> = {
    mustard: 'bg-[#F2C94C] text-[#2B2B2B] hover:bg-[#f6d365]',
    turquoise: 'bg-[#2E9CA6] text-[#FFFDF7] hover:bg-[#35aeb9]',
    terracotta: 'bg-[#D96B43] text-[#FFFDF7] hover:bg-[#e17952]',
    white: 'bg-[#FFFDF7] text-[#2B2B2B] hover:bg-[#F4EBD8]',
    ink: 'bg-[#2B2B2B] text-[#F2C94C] hover:bg-[#3a3a3a]',
    grass: 'bg-[#8FBF6A] text-[#2B2B2B] hover:bg-[#9dcc78]',
  };
  return (
    <button
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      {...(dataStart ? { 'data-start': 'true' } : {})}
      onClick={(e) => {
        sfx.click();
        e.currentTarget.blur();
        onClick?.();
      }}
      className={`qv-btn inline-flex items-center justify-center gap-2 font-display font-black uppercase tracking-wide whitespace-nowrap shrink-0 px-6 py-3 ${palette[variant]} ${className}`}
    >
      <span>{children}</span>
      {showArrow ? <ArrowUpRight className="w-5 h-5 stroke-[3]" aria-hidden="true" /> : null}
    </button>
  );
}

export function KeyHint({
  keyLabel,
  actionLabel,
}: {
  keyLabel: string;
  actionLabel: string;
}) {
  return (
    <span className="qv-plate-sm inline-flex items-center gap-2 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#2B2B2B] bg-[#FFFDF7] whitespace-nowrap shrink-0">
      <kbd className="font-display font-black px-1.5 py-0.5 bg-[#F4EBD8] border-2 border-[#2B2B2B] text-[11px] leading-none">
        {keyLabel}
      </kbd>
      <span>{actionLabel}</span>
    </span>
  );
}

export function KazakhOrnamentDivider({ color = '#2B2B2B', className = '' }: { color?: string; className?: string }) {
  // Crisp flat 2D qoşqar müyiz (ram's horn) repeating border pattern
  return (
    <div
      className={`w-full h-6 border-y-2 border-[#2B2B2B] bg-[#F4EBD8] overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      <svg className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="qv-qoshqar" width="48" height="20" patternUnits="userSpaceOnUse">
            <g fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="square" strokeLinejoin="miter">
              <path d="M2 16 H14 V5 H7 V11 H11" />
              <path d="M46 16 H34 V5 H41 V11 H37" />
              <path d="M14 16 H34" />
            </g>
            <rect x="21" y="4" width="6" height="6" fill="#D96B43" stroke={color} strokeWidth="1.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#qv-qoshqar)" />
      </svg>
    </div>
  );
}

export function CornerHud({
  lang,
  onLangChange,
  muted,
  onToggleMute,
  isFullscreen,
  onToggleFullscreen,
  onLogoClick,
  view,
  onNavigate,
  totalScore,
  userLogin,
  onOpenAuth,
}: {
  lang: Lang;
  onLangChange: (l: Lang) => void;
  muted: boolean;
  onToggleMute: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onLogoClick: () => void;
  view: ViewRoute;
  onNavigate: (v: ViewRoute) => void;
  totalScore: number;
  userLogin?: string | null;
  onOpenAuth?: () => void;
}) {
  const tr = (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) =>
    translate(lang, key, params);
  const isLanding = view === 'landing';

  return (
    <header
      className={`${
        isLanding ? 'fixed top-0 left-0 right-0 z-30' : 'sticky top-0 z-30 bg-[#F4EBD8] border-b-[3px] border-[#2B2B2B]'
      } px-3 sm:px-5 py-3 flex items-center justify-between gap-4`}
    >
      {/* Zone 1: Corner Logo Plate Q. */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            sfx.click();
            onLogoClick();
          }}
          aria-label={tr('brand.homeAria')}
          className="qv-btn bg-[#FFFDF7] text-[#2B2B2B] font-display font-black text-xl sm:text-2xl w-11 h-11 flex items-center justify-center leading-none"
        >
          Q<span className="text-[#D96B43]">.</span>
        </button>
        {!isLanding && (
          <span className="hidden lg:inline-block font-display font-black uppercase text-sm tracking-tight text-[#2B2B2B] whitespace-nowrap shrink-0">
            {tr('brand.name')}
          </span>
        )}
      </div>

      {/* Zone 2: Minimal nav links on inner screens only */}
      {!isLanding && (
        <nav aria-label={tr('nav.primaryAria')} className="hidden md:flex items-center gap-2 lg:gap-4 text-xs font-display font-black uppercase tracking-wide">
          {([
            ['hub', tr('nav.modes')],
            ['live_join', tr('nav.live')],
            ['constructor', tr('nav.constructor')],
            ['profile', tr('nav.profile')],
            ['docs', tr('nav.docs')],
          ] as Array<[ViewRoute, string]>).map(([route, label]) => {
            const active = view === route || (route === 'live_join' && view === 'live_host');
            return (
              <button
                key={route}
                type="button"
                onClick={() => {
                  sfx.click();
                  onNavigate(route);
                }}
                className={`px-3 py-1.5 whitespace-nowrap shrink-0 transition-colors border-2 cursor-pointer ${
                  active
                    ? 'bg-[#F2C94C] border-[#2B2B2B] text-[#2B2B2B] shadow-[2px_2px_0px_#2B2B2B]'
                    : 'border-transparent text-[#2B2B2B] hover:border-[#2B2B2B] hover:bg-[#FFFDF7]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      )}

      {/* Zone 3: Language switch + Sound + Fullscreen (+ compact score inside app) */}
      <div className="flex items-center gap-2 shrink-0">
        {!isLanding && totalScore > 0 && (
          <span className="hidden sm:inline-flex items-center gap-1.5 qv-plate-sm bg-[#F2C94C] px-2.5 py-1.5 text-xs font-display font-black tabular-nums whitespace-nowrap shrink-0">
            {formatNumber(lang, totalScore)}
          </span>
        )}

        {!isLanding && onOpenAuth && (
          <button
            type="button"
            onClick={() => {
              sfx.click();
              if (userLogin) {
                onNavigate('profile');
              } else {
                onOpenAuth();
              }
            }}
            aria-label={userLogin ? userLogin : tr('auth.loginBtn')}
            title={userLogin ? tr('auth.signedInAs', { login: userLogin }) : tr('auth.loginBtn')}
            className={`qv-btn h-10 px-2.5 flex items-center gap-1.5 font-display font-black uppercase text-[11px] whitespace-nowrap shrink-0 ${
              userLogin ? 'bg-[#8FBF6A] text-[#2B2B2B]' : 'bg-[#FFFDF7] text-[#2B2B2B]'
            }`}
          >
            {userLogin ? (
              <>
                <User className="w-4 h-4 stroke-[2.5] shrink-0" />
                <span className="hidden sm:inline max-w-[92px] truncate normal-case">{userLogin}</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4 stroke-[2.5] shrink-0" />
                <span className="hidden sm:inline">{tr('auth.loginBtn')}</span>
              </>
            )}
          </button>
        )}

        <div className="qv-plate-sm h-10 inline-flex items-center bg-[#FFFDF7] p-0.5 shrink-0" role="group" aria-label={tr('lang.switcherAria')}>
          {(['kk', 'ru', 'en'] as Lang[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                sfx.click();
                onLangChange(code);
              }}
              aria-pressed={lang === code}
              className={`h-full px-2 text-[11px] font-display font-black uppercase leading-none whitespace-nowrap cursor-pointer transition-colors ${
                lang === code ? 'bg-[#2B2B2B] text-[#F2C94C]' : 'text-[#2B2B2B] hover:bg-[#F4EBD8]'
              }`}
            >
              {tr(`lang.${code}`)}
            </button>
          ))}
        </div>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? tr('common.soundOn') : tr('common.soundOff')}
          title={muted ? tr('common.soundOn') : tr('common.soundOff')}
          className="qv-btn bg-[#FFFDF7] text-[#2B2B2B] w-10 h-10 flex items-center justify-center shrink-0"
        >
          {muted ? <VolumeX className="w-4 h-4 stroke-[2.5]" /> : <Volume2 className="w-4 h-4 stroke-[2.5]" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleFullscreen();
          }}
          aria-label={tr('common.fullscreen')}
          title={tr('common.fullscreen')}
          className="hidden sm:flex qv-btn bg-[#FFFDF7] text-[#2B2B2B] w-10 h-10 items-center justify-center shrink-0"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4 stroke-[2.5]" /> : <Maximize2 className="w-4 h-4 stroke-[2.5]" />}
        </button>
      </div>
    </header>
  );
}

export function GameCard({
  title,
  description,
  accentColor,
  badge,
  groupLabel,
  onClick,
  icon,
  ctaLabel,
}: {
  title: string;
  description: string;
  accentColor: string;
  badge?: string;
  groupLabel: string;
  onClick: () => void;
  icon: React.ReactNode;
  ctaLabel: string;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        sfx.click();
        onClick();
      }}
      className="qv-btn bg-[#FFFDF7] text-left p-4 flex flex-col justify-between gap-3 h-full w-full group"
    >
      <div className="flex items-start justify-between gap-3 w-full">
        <div
          className="w-11 h-11 border-2 border-[#2B2B2B] flex items-center justify-center shrink-0 shadow-[2px_2px_0px_#2B2B2B]"
          style={{ backgroundColor: accentColor }}
          aria-hidden="true"
        >
          {icon}
        </div>
        {badge ? (
          <span className="font-display font-black text-[10px] uppercase tracking-wider px-2 py-0.5 border-2 border-[#2B2B2B] bg-[#F2C94C] text-[#2B2B2B] shrink-0">
            {badge}
          </span>
        ) : (
          <span className="text-[11px] font-bold text-[#2B2B2B]/60 uppercase tracking-wide shrink-0">
            {groupLabel}
          </span>
        )}
      </div>

      <div className="w-full">
        <h3 className="font-display font-black uppercase text-base text-[#2B2B2B] leading-tight group-hover:text-[#D96B43] transition-colors">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-[#2B2B2B]/75 mt-1.5 leading-snug font-medium">
          {description}
        </p>
      </div>

      <div className="flex items-center justify-between pt-2 border-t-2 border-[#2B2B2B]/15 w-full text-[11px] font-display font-black uppercase text-[#2B2B2B]">
        <span>{ctaLabel}</span>
        <ArrowUpRight className="w-4 h-4 stroke-[3] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
      </div>
    </button>
  );
}

/**
 * Flat 2D cultural Kazakh SVG illustrations (used in Picture->Word, Achievements, and Boss mode).
 */
export function CulturalIconSvg({
  name,
  className = 'w-28 h-28',
  lang = 'kk',
}: {
  name: string;
  className?: string;
  lang?: Lang;
}) {
  switch (name) {
    case 'dombra':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label={translate(lang, 'svg.dombra')}>
          <rect x="6" y="6" width="108" height="108" fill="#F4EBD8" stroke="#2B2B2B" strokeWidth="4" />
          <g transform="rotate(-35 60 62)">
            <ellipse cx="60" cy="78" rx="21" ry="26" fill="#D96B43" stroke="#2B2B2B" strokeWidth="4" />
            <ellipse cx="60" cy="78" rx="14" ry="18" fill="#E9966D" />
            <rect x="55" y="14" width="10" height="46" fill="#B5522E" stroke="#2B2B2B" strokeWidth="3.5" />
            <rect x="52" y="10" width="16" height="8" fill="#2B2B2B" />
            <circle cx="60" cy="74" r="3" fill="#2B2B2B" />
            <rect x="52" y="88" width="16" height="3.5" fill="#2B2B2B" />
            <line x1="58" y1="14" x2="58" y2="88" stroke="#FFFDF7" strokeWidth="1.5" />
            <line x1="62" y1="14" x2="62" y2="88" stroke="#FFFDF7" strokeWidth="1.5" />
          </g>
        </svg>
      );
    case 'yurt':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label={translate(lang, 'svg.yurt')}>
          <rect x="6" y="6" width="108" height="108" fill="#A8CFE4" stroke="#2B2B2B" strokeWidth="4" />
          <rect x="6" y="80" width="108" height="34" fill="#8FBF6A" stroke="#2B2B2B" strokeWidth="3" />
          <path d="M22 82 Q22 36 60 30 Q98 36 98 82 Z" fill="#FFFDF7" stroke="#2B2B2B" strokeWidth="4" />
          <path d="M44 33 Q60 22 76 33" fill="#F2C94C" stroke="#2B2B2B" strokeWidth="3.5" />
          <line x1="22" y1="62" x2="98" y2="62" stroke="#D96B43" strokeWidth="6" />
          <line x1="22" y1="62" x2="98" y2="62" stroke="#2B2B2B" strokeWidth="2" strokeDasharray="6 6" />
          <rect x="51" y="59" width="18" height="23" fill="#D96B43" stroke="#2B2B2B" strokeWidth="3.5" />
        </svg>
      );
    case 'lighthouse':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label={translate(lang, 'svg.lighthouse')}>
          <rect x="6" y="6" width="108" height="108" fill="#5B8FB9" stroke="#2B2B2B" strokeWidth="4" />
          <rect x="6" y="82" width="108" height="32" fill="#2E9CA6" stroke="#2B2B2B" strokeWidth="3" />
          <polygon points="48,84 54,28 66,28 72,84" fill="#FFFDF7" stroke="#2B2B2B" strokeWidth="4" />
          <polygon points="50.5,64 69.5,64 67.5,48 52.5,48" fill="#D96B43" stroke="#2B2B2B" strokeWidth="3" />
          <rect x="52" y="18" width="16" height="10" fill="#F2C94C" stroke="#2B2B2B" strokeWidth="3" />
          <polygon points="48,18 60,9 72,18" fill="#2B2B2B" />
          <polygon points="68,20 108,10 108,34 68,26" fill="#F2C94C" opacity="0.45" />
        </svg>
      );
    case 'camel':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label={translate(lang, 'svg.camel')}>
          <rect x="6" y="6" width="108" height="108" fill="#F4EBD8" stroke="#2B2B2B" strokeWidth="4" />
          <rect x="6" y="84" width="108" height="30" fill="#DECBA8" stroke="#2B2B2B" strokeWidth="3" />
          <path
            d="M28 86 V62 C28 50 38 48 44 55 C48 42 58 42 62 54 C68 42 78 44 80 58 L88 44 C90 36 100 36 101 42 C102 46 98 48 93 48 L88 66 V86 H81 V70 H72 V86 H65 V70 H42 V86 H35 V70 H28"
            fill="#D96B43"
            stroke="#2B2B2B"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <rect x="48" y="54" width="24" height="10" fill="#2E9CA6" stroke="#2B2B2B" strokeWidth="2.5" />
        </svg>
      );
    case 'shanyrak':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label={translate(lang, 'svg.shanyrak')}>
          <rect x="6" y="6" width="108" height="108" fill="#2E9CA6" stroke="#2B2B2B" strokeWidth="4" />
          <circle cx="60" cy="60" r="38" fill="#F2C94C" stroke="#2B2B2B" strokeWidth="5" />
          <circle cx="60" cy="60" r="28" fill="#2E9CA6" stroke="#2B2B2B" strokeWidth="3.5" />
          <path d="M36 44 Q60 60 84 44 M36 76 Q60 60 84 76 M44 36 Q60 60 44 84 M76 36 Q60 60 76 84" stroke="#F2C94C" strokeWidth="4" fill="none" />
          <circle cx="60" cy="60" r="7" fill="#D96B43" stroke="#2B2B2B" strokeWidth="3" />
        </svg>
      );
    case 'eagle':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label={translate(lang, 'svg.eagle')}>
          <rect x="6" y="6" width="108" height="108" fill="#5B8FB9" stroke="#2B2B2B" strokeWidth="4" />
          <circle cx="60" cy="46" r="20" fill="#F2C94C" stroke="#2B2B2B" strokeWidth="3.5" />
          <path d="M18 68 Q40 50 60 66 Q80 50 102 68 Q82 74 70 86 L60 76 L50 86 Q38 74 18 68 Z" fill="#F2C94C" stroke="#2B2B2B" strokeWidth="4" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label={translate(lang, 'svg.star')}>
          <rect x="6" y="6" width="108" height="108" fill="#F2C94C" stroke="#2B2B2B" strokeWidth="4" />
          <polygon
            points="60,20 71,44 97,47 78,66 83,92 60,79 37,92 42,66 23,47 49,44"
            fill="#FFFDF7"
            stroke="#2B2B2B"
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
