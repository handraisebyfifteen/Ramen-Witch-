import type { ReactNode } from 'react';
import chicken from '../../art/witches/web/chicken.webp';
import group from '../../art/witches/web/group.webp';
import katsuobushi from '../../art/witches/web/katsuobushi.webp';
import kombu from '../../art/witches/web/kombu.webp';
import niboshi from '../../art/witches/web/niboshi.webp';
import pork from '../../art/witches/web/pork.webp';
import shellfish from '../../art/witches/web/shellfish.webp';
import { Strings } from '../i18n/strings';
import { Witch6 } from '../engine/timeline';

// Only the files in art/witches/web/ are imported, so they get hashed names under /assets/.
// Character art is not a UI colour: the green robe of the kombu witch stays. The kombu witch never appears on
// the bowl screen, where the salinity glow is, and no UI element takes her green.

/** Natural size of each file. */
export const WITCH_ART: Record<Witch6, { src: string; w: number; h: number }> = {
  katsuobushi: { src: katsuobushi, w: 480, h: 720 },
  chicken: { src: chicken, w: 335, h: 720 },
  pork: { src: pork, w: 334, h: 720 },
  kombu: { src: kombu, w: 322, h: 720 },
  shellfish: { src: shellfish, w: 261, h: 720 },
  niboshi: { src: niboshi, w: 350, h: 720 },
};
export const GROUP_ART = { src: group, w: 1600, h: 894 };

/** The leader (仕切り役) speaks for the app on the bowl screen and gives the final order. */
export const LEADER: Witch6 = 'katsuobushi';

interface ImgProps {
  witch: Witch6;
  t: Strings;
  /** Kept for callers; the witches appear in both themes (owner, 2026-11-29). */
  costume?: boolean;
  /** `portrait`: the upper body in a square card. `figure`: the whole figure at the given height. */
  mode?: 'portrait' | 'figure';
  size?: number;
  lazy?: boolean;
  /** Decorative repeats get an empty alt. */
  decorative?: boolean;
}

/**
 * A witch picture. The witches are the characters, not a Halloween costume, so they show in both themes
 * (owner, 2026-11-29). The Halloween extras (the group picture, the costumed guests, the ghost) stay costume-only.
 */
export function WitchImage({ witch, t, mode = 'figure', size = 96, lazy = false, decorative = false }: ImgProps) {
  const a = WITCH_ART[witch];
  const alt = decorative ? '' : t.witches[witch];
  if (mode === 'portrait') {
    return (
      <img className="witch-img portrait" src={a.src} alt={alt} width={size} height={size}
        loading={lazy ? 'lazy' : undefined} style={{ objectFit: 'cover', objectPosition: 'top' }} />
    );
  }
  return (
    <img className="witch-img" src={a.src} alt={alt} width={Math.round((size * a.w) / a.h)} height={size}
      loading={lazy ? 'lazy' : undefined} />
  );
}

export function GroupImage({ t, costume }: { t: Strings; costume: boolean }) {
  if (!costume) return null;
  return <img className="deco group-img" src={GROUP_ART.src} alt={t.groupAlt} width={GROUP_ART.w} height={GROUP_ART.h} />;
}

/** A witch says a line, with her picture, in both themes. The line is a PLACEHOLDER: the owner writes the real dialogue. */
export function Say({ witch, t, children, lazy }: { witch: Witch6; t: Strings; costume?: boolean; children: ReactNode; lazy?: boolean }) {
  return (
    <div className="say">
      <WitchImage witch={witch} t={t} costume mode="figure" size={96} lazy={lazy} />
      <div className="bubble" data-placeholder="true">{children}</div>
    </div>
  );
}
