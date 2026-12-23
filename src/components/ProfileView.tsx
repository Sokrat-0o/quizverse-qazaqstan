import { LogIn, LogOut, Trophy, UserPlus } from 'lucide-react';
import type { AuthUser, Lang, LeaderboardEntry, PlayerProgress } from '../types/quiz';
import { CATEGORY_COLORS, getCategoryLabel } from '../data/i18n';
import { ACHIEVEMENTS } from '../data/kazakhContent';
import { computeAccuracy, getWeakTopics } from '../game/scoring';
import { formatNumber, translate, type I18nKey } from '../i18n';
import { sfx } from '../utils/sound';
import { CulturalIconSvg, Plate } from './DesignSystem';

export default function ProfileView({
  progress,
  leaderboard,
  lang,
  onUpdateNickname,
  authUser,
  onOpenAuth,
  onLogout,
}: {
  progress: PlayerProgress;
  leaderboard: LeaderboardEntry[];
  lang: Lang;
  onUpdateNickname: (name: string) => void;
  authUser?: AuthUser | null;
  onOpenAuth?: (mode: 'login' | 'register') => void;
  onLogout?: () => void;
}) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) =>
    translate(lang, key, params);
  const acc = computeAccuracy(progress.totalCorrect, progress.totalAnswered);
  const weakTopics = getWeakTopics(progress.topicStats);
  const displayName = progress.nickname || tr('common.defaultPlayer');

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-20 space-y-6">
      {/* Player summary */}
      <Plate className="p-4 sm:p-7 bg-[#FFFDF7] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 sm:gap-5">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <CulturalIconSvg
            name={progress.avatarIcon || 'eagle'}
            lang={lang}
            className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 shadow-[4px_4px_0px_#2B2B2B]"
          />
          <div className="space-y-1.5 min-w-0 flex-1">
            <label htmlFor="profile-nick" className="block text-[11px] font-display font-black uppercase text-[#D96B43]">
              {tr('profile.title')}
            </label>
            <input
              id="profile-nick"
              value={displayName}
              maxLength={28}
              onChange={(e) => onUpdateNickname(e.target.value)}
              className="px-3 py-1.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] font-display font-black text-base sm:text-xl text-[#2B2B2B] w-full sm:w-64"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 w-full sm:w-auto">
          <div className="border-2 border-[#2B2B2B] bg-[#F2C94C] px-4 py-2.5 text-center">
            <div className="text-[10px] font-display font-black uppercase">{tr('common.score')}</div>
            <div className="text-xl font-display font-black tabular-nums">{formatNumber(lang, progress.totalScore)}</div>
          </div>
          <div className="border-2 border-[#2B2B2B] bg-[#F4EBD8] px-4 py-2.5 text-center">
            <div className="text-[10px] font-display font-black uppercase">{tr('common.accuracy')}</div>
            <div className="text-xl font-display font-black tabular-nums">{acc}%</div>
          </div>
          <div className="border-2 border-[#2B2B2B] bg-[#F4EBD8] px-4 py-2.5 text-center">
            <div className="text-[10px] font-display font-black uppercase">{tr('common.streak')}</div>
            <div className="text-xl font-display font-black tabular-nums">{progress.bestStreak}x</div>
          </div>
        </div>
      </Plate>

      {/* Account login / registration bar */}
      <Plate small className="px-4 py-3 bg-[#FFFDF7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm font-display font-bold text-[#2B2B2B]">
          {authUser ? tr('auth.signedInAs', { login: authUser.login }) : tr('auth.guestNote')}
        </p>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
          {authUser ? (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onLogout?.();
              }}
              className="col-span-2 sm:col-auto qv-btn bg-[#D96B43] text-[#FFFDF7] px-3.5 py-2.5 sm:py-2 text-xs font-display font-black uppercase flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5 stroke-[2.6]" />
              <span>{tr('auth.logoutBtn')}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  onOpenAuth?.('login');
                }}
                className="qv-btn bg-[#F2C94C] text-[#2B2B2B] px-3.5 py-2.5 sm:py-2 text-xs font-display font-black uppercase flex items-center justify-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5 stroke-[2.6]" />
                <span>{tr('auth.loginBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  onOpenAuth?.('register');
                }}
                className="qv-btn bg-[#FFFDF7] text-[#2B2B2B] px-3.5 py-2.5 sm:py-2 text-xs font-display font-black uppercase flex items-center justify-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5 stroke-[2.6]" />
                <span>{tr('auth.registerBtn')}</span>
              </button>
            </>
          )}
        </div>
      </Plate>

      {/* Badges & Weak Topics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Plate className="p-5 sm:p-6 bg-[#FFFDF7] space-y-4">
          <h3 className="font-display font-black uppercase text-xl text-[#2B2B2B]">{tr('profile.badgesTitle')}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {ACHIEVEMENTS.map((b) => {
              const unlocked = progress.unlockedBadges.includes(b.id);
              const titleKey = `badge.${b.id}.title` as I18nKey;
              const descKey = `badge.${b.id}.desc` as I18nKey;
              return (
                <div
                  key={b.id}
                  className={`border-2 border-[#2B2B2B] p-3 text-center space-y-2 ${
                    unlocked ? 'bg-[#FFFDF7] shadow-[3px_3px_0px_#2B2B2B]' : 'bg-[#E6DEC9] opacity-55 grayscale'
                  }`}
                >
                  <div className="flex justify-center">
                    <CulturalIconSvg name={b.icon} lang={lang} className="w-12 h-12" />
                  </div>
                  <div className="font-display font-black text-xs leading-tight">{tr(titleKey)}</div>
                  <div className="text-[10px] font-medium text-[#2B2B2B]/75 leading-snug">{tr(descKey)}</div>
                </div>
              );
            })}
          </div>
        </Plate>

        <Plate className="p-5 sm:p-6 bg-[#FFFDF7] space-y-4">
          <h3 className="font-display font-black uppercase text-xl text-[#2B2B2B]">{tr('profile.weakTopics')}</h3>
          {weakTopics.length === 0 ? (
            <p className="text-sm text-[#2B2B2B]/70">{tr('profile.noStatsYet')}</p>
          ) : (
            <div className="space-y-3">
              {weakTopics.map((tp) => (
                <div key={tp.category} className="space-y-1">
                  <div className="flex justify-between text-xs font-display font-black">
                    <span>{getCategoryLabel(tp.category, lang)}</span>
                    <span className="tabular-nums">{tp.accuracy}% ({tp.total})</span>
                  </div>
                  <div className="w-full h-4 border-2 border-[#2B2B2B] bg-[#F4EBD8]">
                    <div
                      className="h-full"
                      style={{
                        width: `${tp.accuracy}%`,
                        backgroundColor: CATEGORY_COLORS[tp.category],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Plate>
      </div>

      {/* Global Leaderboard */}
      <Plate className="p-5 sm:p-6 bg-[#FFFDF7] space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-6 h-6 text-[#D96B43] stroke-[2.5]" />
          <h3 className="font-display font-black uppercase text-xl text-[#2B2B2B]">{tr('profile.leaderboardTitle')}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b-[3px] border-[#2B2B2B] font-display font-black uppercase text-xs">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">{tr('profile.colPlayer')}</th>
                <th className="py-2 pr-3">{tr('profile.colMode')}</th>
                <th className="py-2 pr-3 text-right">{tr('common.accuracy')}</th>
                <th className="py-2 text-right">{tr('common.score')}</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((row, idx) => {
                const modeKey = `mode.${row.mode}.title` as I18nKey;
                return (
                  <tr key={row.id} className={`border-b border-[#2B2B2B]/20 ${idx === 0 ? 'bg-[#F2C94C]/35 font-bold' : ''}`}>
                    <td className="py-2.5 pr-3 font-display font-black tabular-nums">{idx + 1}</td>
                    <td className="py-2.5 pr-3 font-semibold">{row.nickname}</td>
                    <td className="py-2.5 pr-3 uppercase text-xs font-bold text-[#2B2B2B]/70">
                      {translate(lang, modeKey) || row.mode}
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums">{row.accuracy > 0 ? `${row.accuracy}%` : '—'}</td>
                    <td className="py-2.5 text-right font-display font-black tabular-nums">{formatNumber(lang, row.score)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Plate>
    </div>
  );
}
