import {
  Briefcase,
  Cpu,
  HeartPulse,
  Music,
  Palette,
  Sparkles,
  Trophy,
  Wrench,
} from 'lucide-react';
import { getSafeImageUrl } from '../utils/safeUrl';

const CATEGORY_THEMES = {
  Technology: {
    bg: 'from-indigo-50 via-sky-50 to-white',
    accent: 'text-indigo-600',
    badge: 'bg-indigo-100/80 text-indigo-700 border-indigo-200',
    orb1: 'bg-indigo-300/35',
    orb2: 'bg-sky-300/30',
    Icon: Cpu,
  },
  Design: {
    bg: 'from-violet-50 via-fuchsia-50 to-white',
    accent: 'text-violet-600',
    badge: 'bg-violet-100/80 text-violet-700 border-violet-200',
    orb1: 'bg-violet-300/35',
    orb2: 'bg-pink-200/40',
    Icon: Palette,
  },
  Music: {
    bg: 'from-sky-50 via-indigo-50 to-white',
    accent: 'text-sky-600',
    badge: 'bg-sky-100/80 text-sky-700 border-sky-200',
    orb1: 'bg-sky-300/35',
    orb2: 'bg-indigo-200/40',
    Icon: Music,
  },
  Business: {
    bg: 'from-slate-100 via-indigo-50 to-white',
    accent: 'text-slate-700',
    badge: 'bg-slate-200/80 text-slate-800 border-slate-300',
    orb1: 'bg-indigo-200/40',
    orb2: 'bg-slate-300/30',
    Icon: Briefcase,
  },
  Workshop: {
    bg: 'from-cyan-50 via-blue-50 to-white',
    accent: 'text-cyan-700',
    badge: 'bg-cyan-100/80 text-cyan-800 border-cyan-200',
    orb1: 'bg-cyan-300/30',
    orb2: 'bg-blue-200/40',
    Icon: Wrench,
  },
  Wellness: {
    bg: 'from-emerald-50 via-teal-50 to-white',
    accent: 'text-emerald-600',
    badge: 'bg-emerald-100/80 text-emerald-700 border-emerald-200',
    orb1: 'bg-emerald-300/35',
    orb2: 'bg-teal-200/40',
    Icon: HeartPulse,
  },
  Culture: {
    bg: 'from-amber-50 via-orange-50 to-white',
    accent: 'text-amber-600',
    badge: 'bg-amber-100/80 text-amber-800 border-amber-200',
    orb1: 'bg-amber-300/35',
    orb2: 'bg-orange-200/35',
    Icon: Sparkles,
  },
  Sports: {
    bg: 'from-blue-50 via-emerald-50 to-white',
    accent: 'text-blue-600',
    badge: 'bg-blue-100/80 text-blue-700 border-blue-200',
    orb1: 'bg-blue-300/35',
    orb2: 'bg-emerald-200/35',
    Icon: Trophy,
  },
};

export function getCategoryBadgeClass(category) {
  return CATEGORY_THEMES[category]?.badge || 'bg-indigo-50 text-indigo-700 border-indigo-200';
}

export default function EventArtwork({ category, imageUrl, title, className = 'h-48' }) {
  const safeSrc = getSafeImageUrl(imageUrl);
  const theme = CATEGORY_THEMES[category] || CATEGORY_THEMES.Technology;
  const Icon = theme.Icon;

  if (safeSrc) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={safeSrc}
          alt={title || category}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${theme.bg} ${className}`}
    >
      <div
        className={`absolute -right-8 -top-8 h-36 w-36 rounded-full blur-2xl ${theme.orb1}`}
        aria-hidden="true"
      />
      <div
        className={`absolute -bottom-10 -left-6 h-36 w-36 rounded-full blur-2xl ${theme.orb2}`}
        aria-hidden="true"
      />
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.22]"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id={`grid-${category || 'default'}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#94a3b8" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#grid-${category || 'default'})`} />
      </svg>

      <div className="relative flex flex-col items-center gap-2">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/80 bg-white/85 shadow-sm backdrop-blur">
          <Icon className={`h-7 w-7 ${theme.accent}`} />
        </div>
        <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-slate-600 backdrop-blur">
          {category || 'Event'}
        </span>
      </div>
    </div>
  );
}
