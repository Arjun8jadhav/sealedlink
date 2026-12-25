import type { FormTheme } from '@/types/form';

export interface ThemeConfig {
  id: FormTheme;
  label: string;
  tagline: string;
  pageBg: string;
  cardBg: string;
  headingText: string;
  bodyText: string;
  mutedText: string;
  accentButton: string;
  optionBase: string;
  optionSelected: string;
  progressTrack: string;
  progressFill: string;
  badgeBg: string;
  inputClass: string;
}

export const FORM_THEMES: Record<FormTheme, ThemeConfig> = {
  romantic: {
    id: 'romantic',
    label: 'Romantic',
    tagline: 'Warm rose & soft plum glow',
    pageBg:
      'bg-gradient-to-br from-rose-950 via-fuchsia-950 to-amber-950 text-rose-50',
    cardBg:
      'bg-white/10 backdrop-blur-xl border border-rose-200/20 shadow-2xl shadow-rose-950/50',
    headingText: 'text-rose-50',
    bodyText: 'text-rose-100/90',
    mutedText: 'text-rose-200/70',
    accentButton:
      'bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-400 hover:to-pink-400 text-white shadow-lg shadow-rose-500/30',
    optionBase:
      'bg-white/5 border-rose-200/20 text-rose-50 hover:bg-white/15 hover:border-rose-300/40',
    optionSelected:
      'bg-rose-500/30 border-rose-300 text-white ring-2 ring-rose-400/50',
    progressTrack: 'bg-rose-200/15',
    progressFill: 'bg-gradient-to-r from-rose-400 to-pink-300',
    badgeBg: 'bg-rose-500/20 text-rose-200 border border-rose-400/30',
    inputClass:
      'bg-white/10 border-rose-200/25 text-white placeholder:text-rose-200/50 focus:border-rose-300 focus:ring-rose-400/30',
  },
  funny: {
    id: 'funny',
    label: 'Funny / Playful',
    tagline: 'Bright coral & sunny peach energy',
    pageBg:
      'bg-gradient-to-br from-amber-50 via-orange-100 to-rose-100 text-stone-900',
    cardBg:
      'bg-white/90 backdrop-blur-lg border border-orange-200 shadow-xl shadow-orange-200/50',
    headingText: 'text-stone-900',
    bodyText: 'text-stone-700',
    mutedText: 'text-stone-500',
    accentButton:
      'bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-400 hover:to-rose-400 text-white shadow-md shadow-orange-500/25',
    optionBase:
      'bg-orange-50/70 border-orange-200 text-stone-800 hover:bg-orange-100/80 hover:border-orange-300',
    optionSelected:
      'bg-orange-500 text-white border-orange-500 ring-2 ring-orange-300',
    progressTrack: 'bg-orange-200/70',
    progressFill: 'bg-gradient-to-r from-orange-500 to-rose-500',
    badgeBg: 'bg-orange-100 text-orange-800 border border-orange-200',
    inputClass:
      'bg-white border-orange-200 text-stone-900 placeholder:text-stone-400 focus:border-orange-400 focus:ring-orange-200',
  },
  serious: {
    id: 'serious',
    label: 'Serious / Sincere',
    tagline: 'Deep midnight indigo & crisp slate',
    pageBg:
      'bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-slate-50',
    cardBg:
      'bg-slate-900/75 backdrop-blur-xl border border-indigo-400/20 shadow-2xl shadow-black/60',
    headingText: 'text-slate-50',
    bodyText: 'text-slate-200',
    mutedText: 'text-slate-400',
    accentButton:
      'bg-indigo-500 hover:bg-indigo-400 text-white shadow-lg shadow-indigo-500/25',
    optionBase:
      'bg-slate-800/60 border-slate-700 text-slate-100 hover:bg-slate-800 hover:border-indigo-400/50',
    optionSelected:
      'bg-indigo-500/25 border-indigo-400 text-white ring-2 ring-indigo-400/40',
    progressTrack: 'bg-slate-800',
    progressFill: 'bg-indigo-400',
    badgeBg: 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30',
    inputClass:
      'bg-slate-800/70 border-slate-700 text-white placeholder:text-slate-400 focus:border-indigo-400 focus:ring-indigo-400/30',
  },
  sad: {
    id: 'sad',
    label: 'Sad / Bittersweet',
    tagline: 'Muted twilight blue & gentle rain',
    pageBg:
      'bg-gradient-to-br from-slate-900 via-sky-950 to-zinc-900 text-sky-50',
    cardBg:
      'bg-slate-900/60 backdrop-blur-xl border border-sky-200/15 shadow-2xl shadow-black/50',
    headingText: 'text-sky-50',
    bodyText: 'text-sky-100/85',
    mutedText: 'text-sky-200/60',
    accentButton:
      'bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-900/40',
    optionBase:
      'bg-white/5 border-sky-200/15 text-sky-100 hover:bg-white/10 hover:border-sky-300/30',
    optionSelected:
      'bg-sky-500/25 border-sky-300 text-white ring-2 ring-sky-400/40',
    progressTrack: 'bg-sky-200/10',
    progressFill: 'bg-sky-400',
    badgeBg: 'bg-sky-500/15 text-sky-200 border border-sky-300/25',
    inputClass:
      'bg-white/5 border-sky-200/20 text-white placeholder:text-sky-200/45 focus:border-sky-300 focus:ring-sky-400/25',
  },
  minimal: {
    id: 'minimal',
    label: 'Minimal',
    tagline: 'Clean warm stone & off-white',
    pageBg:
      'bg-gradient-to-br from-stone-100 via-neutral-50 to-stone-200 text-stone-900',
    cardBg:
      'bg-white border border-stone-200 shadow-lg shadow-stone-200/60',
    headingText: 'text-stone-900',
    bodyText: 'text-stone-700',
    mutedText: 'text-stone-500',
    accentButton:
      'bg-stone-900 hover:bg-stone-800 text-white shadow-sm',
    optionBase:
      'bg-stone-50 border-stone-200 text-stone-800 hover:bg-stone-100 hover:border-stone-300',
    optionSelected:
      'bg-stone-900 text-white border-stone-900 ring-2 ring-stone-300',
    progressTrack: 'bg-stone-200',
    progressFill: 'bg-stone-900',
    badgeBg: 'bg-stone-100 text-stone-700 border border-stone-200',
    inputClass:
      'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:ring-stone-200',
  },
};

export function getThemeConfig(theme?: FormTheme | null): ThemeConfig {
  return FORM_THEMES[theme ?? 'romantic'] ?? FORM_THEMES.romantic;
}
