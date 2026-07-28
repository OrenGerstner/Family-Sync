import type { Profile } from '@/types/domain'

export function Avatar({ profile, size = 40 }: { profile: Profile; size?: number }) {
  const style = { width: size, height: size, backgroundColor: profile.color }

  if (profile.avatar_fallback_type === 'image' && profile.avatar_url) {
    return (
      <img
        src={profile.avatar_url}
        alt={profile.display_name}
        style={{ width: size, height: size }}
        className="rounded-full object-cover"
      />
    )
  }

  if (profile.avatar_fallback_type === 'emoji' && profile.avatar_emoji) {
    return (
      <div
        style={{ ...style, fontSize: size * 0.55 }}
        className="flex items-center justify-center rounded-full"
      >
        {profile.avatar_emoji}
      </div>
    )
  }

  return (
    <div
      style={{ ...style, fontSize: size * 0.4 }}
      className="flex items-center justify-center rounded-full font-semibold text-white"
    >
      {profile.initials || profile.display_name.slice(0, 2).toUpperCase()}
    </div>
  )
}
