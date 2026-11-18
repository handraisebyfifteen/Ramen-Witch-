// Plain-text export of Recipe Book pages. Never prints personal or location information
// (no region name, no user name).
import { SALT_SCALE } from '../data/constants';
import { pointsPerWave, tareSalinity } from './salinity';
import { ChashuPage, Session, SoupPage, TarePage, Tools } from '../store/types';
import { TARE_DENSITY } from '../data/constants';

const r = (v: number, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toString();

export function tarePageSalinity(p: TarePage): number {
  return tareSalinity(p.ingredients, p.finalG ?? undefined);
}

export function pageWaveRise(p: TarePage, soupPct = 0, bowlG = 350): number {
  return pointsPerWave(5 * TARE_DENSITY[p.type], bowlG, tarePageSalinity(p), soupPct);
}

export function exportTare(p: TarePage): string {
  return [
    `# ${p.name} (${p.type})`,
    ...p.ingredients.map((i) => `- ${i.name}: ${r(i.grams)} g, salt ${r(i.saltPct)}%`),
    p.finalG ? `Final weight: ${r(p.finalG)} g` : '',
    `Salinity (wand power): ${r(tarePageSalinity(p), 2)}%`,
    `One wave raises a 350 g bowl by about ${r(pageWaveRise(p), 2)} points`,
  ].filter(Boolean).join('\n');
}

export function exportSoup(p: SoupPage): string {
  return [`# ${p.name}`, `${p.soup} / ${p.richness}`, `Per liter of finished soup: ${r(p.perL, 3)}`, p.note].filter(Boolean).join('\n');
}

export function exportSession(s: Session): string {
  return [
    `# ${s.date} ${s.soup} (${s.richness})`,
    `Pot: ${s.potName}`,
    `Finished: planned ${r(s.plannedL, 2)} L, actual ${r(s.actualL, 2)} L`,
    `Water used: ${r(s.waterL, 2)} L`,
    s.brix !== null ? `Brix: ${r(s.brix)}` : '',
    `Water: ${s.waterType}${s.hardness !== null ? ` (hardness ${s.hardness})` : ''}`,
    s.tasteLevel !== null ? `Taste level: ${s.tasteLevel} (${SALT_SCALE[s.tasteLevel as 1].en})` : '',
    s.toppedUp !== null ? `Top-up cast: ${s.toppedUp ? 'yes' : 'no'}` : '',
  ].filter(Boolean).join('\n');
}

export function exportTools(t: Tools): string {
  return [
    '# Tools',
    ...t.spoons.map((s) => `- Wand ${s.name}: ${r(s.ml)} ml`),
    t.staffMl ? `- Staff (ladle): ${r(t.staffMl)} ml` : '',
    ...t.pots.map((p) => `- Pot ${p.name}: ${p.type}, ${p.diameter} x ${p.depth} cm`),
  ].filter(Boolean).join('\n');
}

export function exportChashu(c: ChashuPage): string {
  return [
    `# ${c.name}`,
    `Method: ${c.method}, ${c.shape}, ${r(c.thicknessCm)} cm`,
    c.targetC !== null ? `Core target: ${r(c.targetC)}°C` : '',
    c.bathC !== null ? `Bath: ${r(c.bathC)}°C` : '',
    c.totalMin !== null ? `Total time: ${Math.round(c.totalMin)} min` : '',
    c.note,
    'Heating rules change by place. Follow your local rules first.',
  ].filter(Boolean).join('\n');
}
