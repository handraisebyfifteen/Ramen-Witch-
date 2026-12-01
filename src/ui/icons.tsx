import type { ReactNode } from 'react';

/** Line icons for the tab bar and the flow strip. Drawn in currentColor so each theme colours them. */
export type IconName = 'plan' | 'cook' | 'tare' | 'bowl' | 'more' | 'chashu' | 'guests' | 'book' | 'settings';

const PATHS: Record<IconName, ReactNode> = {
  // A witch's hat: the Plan tab is where the witches are picked.
  plan: <>
    <path d="M12.5 3.2c2.4.6 4 2.3 4.6 4.4-1.6-.9-3.1-1-4.1-.4L15.6 17H8.4l2.9-9.3c.4-1.9.8-3.4 1.2-4.5z" />
    <path d="M3.5 17.8c2.4 1.5 5.4 2.2 8.5 2.2s6.1-.7 8.5-2.2" />
    <path d="M9.2 14.4h5.6" />
  </>,
  // A stock pot with steam.
  cook: <>
    <path d="M4.5 10.5h15v4.2a5 5 0 0 1-5 5h-5a5 5 0 0 1-5-5z" />
    <path d="M2.5 11.5h2M19.5 11.5h2" />
    <path d="M9 7.5c0-1.4 1.2-1.6 1.2-3M13.8 7.5c0-1.4 1.2-1.6 1.2-3" />
  </>,
  // The tare's magic circle.
  tare: <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 5l4.1 12.7L5.3 9.8h13.4L7.9 17.7z" />
  </>,
  // A ramen bowl with chopsticks.
  bowl: <>
    <path d="M3 11.5h18c0 4.4-4 7.5-9 7.5s-9-3.1-9-7.5z" />
    <path d="M9 20.5h6" />
    <path d="M13 3.5l-3 6.5M18.5 4.5l-5.5 5.5" />
  </>,
  more: <>
    <circle cx="5.5" cy="12" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="18.5" cy="12" r="1.6" fill="currentColor" stroke="none" />
  </>,
  // A rolled chashu slice.
  chashu: <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 12.2c0-1 1.6-1 1.6 0 0 1.9-3.6 1.9-3.6-.6 0-3 5.6-3 5.6.8 0 4.2-7.6 4.2-7.6-.8" />
  </>,
  // A soft-boiled egg: the toppings.
  guests: <>
    <path d="M12 3.5c3.6 0 6.5 5 6.5 9.2A6.5 6.5 0 0 1 5.5 12.7C5.5 8.5 8.4 3.5 12 3.5z" />
    <circle cx="12" cy="13.5" r="3" />
  </>,
  book: <>
    <path d="M4 5.5h5.5A2.5 2.5 0 0 1 12 8v11a2 2 0 0 0-2-2H4z" />
    <path d="M20 5.5h-5.5A2.5 2.5 0 0 0 12 8v11a2 2 0 0 1 2-2h6z" />
  </>,
  settings: <>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </>,
};

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false"
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </svg>
  );
}

/** The app mark: a bowl of gold broth under a crescent moon, steam rising. */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg className="logo-mark" viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="logo-sky" cx="50%" cy="35%" r="70%">
          <stop offset="0" stopColor="#4a3690" />
          <stop offset="1" stopColor="#17133a" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill="url(#logo-sky)" stroke="#f2c14e" strokeOpacity=".7" />
      <path d="M27.5 6.5a6 6 0 1 0 5.2 8.6 4.8 4.8 0 1 1-5.2-8.6z" fill="#f2c14e" />
      <path d="M15 15.5c0-2 1.6-2.2 1.6-4.2M20.5 15.5c0-2 1.6-2.2 1.6-4.2" fill="none" stroke="#f4f1ff" strokeOpacity=".75" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M8 21h24c0 6-5.4 10.5-12 10.5S8 27 8 21z" fill="#2a2160" stroke="#f4f1ff" strokeWidth="1.4" />
      <ellipse cx="20" cy="21" rx="12" ry="2.6" fill="#f2c14e" />
    </svg>
  );
}
