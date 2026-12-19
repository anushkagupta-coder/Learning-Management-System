import { useEffect, useState } from 'react';
import { Award, Flame, Lock, Shield, Sparkles, Star, Target, Trophy, Zap } from 'lucide-react';
import { apiClient } from '../api/client';

export const BADGE_ICON_OPTIONS = [
  { id: 'sparkles', label: 'Sparkles', Icon: Sparkles },
  { id: 'flame', label: 'Flame', Icon: Flame },
  { id: 'trophy', label: 'Trophy', Icon: Trophy },
  { id: 'award', label: 'Award', Icon: Award },
  { id: 'zap', label: 'Lightning', Icon: Zap },
  { id: 'target', label: 'Target', Icon: Target },
  { id: 'shield', label: 'Shield', Icon: Shield },
  { id: 'star', label: 'Star', Icon: Star },
];

const ICON_MAP = Object.fromEntries(BADGE_ICON_OPTIONS.map((o) => [o.id, o.Icon]));

export default function BadgeAvatar({ badge, locked = false, size = 'md', refreshKey }) {
  const [imgSrc, setImgSrc] = useState(null);

  useEffect(() => {
    if (!badge?.id || !badge?.hasBadgeImage) {
      setImgSrc(null);
      return;
    }
    let active = true;
    let url = null;
    apiClient
      .get(`/gamification/achievements/${badge.id}/image`, { responseType: 'blob' })
      .then((res) => {
        if (!active) return;
        url = URL.createObjectURL(res.data);
        setImgSrc(url);
      })
      .catch(() => {
        if (active) setImgSrc(null);
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [badge?.id, badge?.hasBadgeImage, refreshKey]);

  const sizeClass = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-8 w-8' : 'h-11 w-11';
  const Icon = ICON_MAP[badge?.badgeIcon?.toLowerCase()] || Award;

  if (imgSrc) {
    return (
      <div
        className={`relative ${sizeClass} shrink-0 overflow-hidden rounded-2xl border ${
          locked ? 'border-[var(--border-subtle)] grayscale opacity-60' : 'border-amber-400/60 shadow-sm'
        }`}
      >
        <img src={imgSrc} alt={badge?.title || 'Badge'} className="h-full w-full object-cover" />
        {locked && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
            <Lock className="h-3.5 w-3.5" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-2xl ${
        locked
          ? 'bg-slate-500/15 text-[var(--text-secondary)]'
          : 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-sm shadow-amber-500/25'
      }`}
    >
      {locked ? <Lock className="h-4 w-4" /> : <Icon className="h-5 w-5" />}
    </div>
  );
}
