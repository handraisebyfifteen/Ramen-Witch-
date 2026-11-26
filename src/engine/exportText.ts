// Plain-text export of Recipe Book pages, in the app language. Never prints personal or location
// information (no region name, no user name).
import { SaltLevel, TARE_DENSITY } from '../data/constants';
import { Strings } from '../i18n/strings';
import { ChashuPage, OilPage, Session, SoupPage, TarePage, Tools } from '../store/types';
import { MIN_TARGET_C } from './chashu';
import { pointsPerWave, tareSalinity } from './salinity';
import { resolveIngredientMetadata } from '../data/tareIngredients';
import { effectiveTareType } from './circle';

const r = (v: number, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toString();

export function tarePageSalinity(p: TarePage): number {
  return tareSalinity(p.ingredients, p.finalG ?? undefined);
}

export function pageWaveRise(p: TarePage, soupPct = 0, bowlG = 350): number {
  return pointsPerWave(5 * TARE_DENSITY[p.type], bowlG, tarePageSalinity(p), soupPct);
}

export function exportTare(p: TarePage, t: Strings): string {
  return [
    `# ${p.name} (${t[effectiveTareType(p.type, p.ingredients)]})`,
    ...p.ingredients.map((i) => {
      const meta = resolveIngredientMetadata(i);
      const roles = meta.roles.map((role) => t.circleRoles[role]).join(' + ');
      const crest = meta.crest ? `, ${t.crest}: ${t.crestNames[meta.crest]}` : '';
      return `- ${i.name}: ${r(i.grams)} g, ${t.ex.salt} ${r(i.saltPct)}%, ${t.roles}: ${roles}${crest}`;
    }),
    p.finalG ? `${t.ex.finalWeight}: ${r(p.finalG)} g` : '',
    `${t.ex.power}: ${r(tarePageSalinity(p), 2)}%`,
    t.ex.wave(r(pageWaveRise(p), 2)),
  ].filter(Boolean).join('\n');
}

export function exportSoup(p: SoupPage, t: Strings): string {
  return [`# ${p.name}`, `${t.soups[p.soup]} / ${t[p.richness]}`, `${t.ex.perLiter}: ${r(p.perL, 3)}`, p.note].filter(Boolean).join('\n');
}

export function exportSession(s: Session, t: Strings): string {
  return [
    `# ${s.date} ${t.soups[s.soup]} (${t[s.richness]})`,
    s.potName ? `${t.ex.pot}: ${s.potName}` : '',
    `${t.ex.finished}: ${t.ex.planned} ${r(s.plannedL, 2)} L, ${t.ex.actual} ${r(s.actualL, 2)} L`,
    `${t.ex.water}: ${r(s.waterL, 2)} L`,
    s.brix !== null ? `${t.ex.brix}: ${r(s.brix)}` : '',
    `${t.ex.waterType}: ${t.waterTypes[s.waterType]}${s.hardness !== null ? ` (${t.ex.hardness} ${s.hardness})` : ''}`,
    s.tasteLevel !== null ? `${t.ex.taste}: ${s.tasteLevel} (${t.levels[s.tasteLevel as SaltLevel]})` : '',
    s.strength ? `${t.ex.strength}: ${t.strengths[s.strength]}` : '',
    s.expectedLow !== null && s.expectedLow !== undefined && s.expectedHigh !== null && s.expectedHigh !== undefined ? `${t.ex.expected}: ${r(s.expectedLow, 2)}%-${r(s.expectedHigh, 2)}%` : '',
    s.toppedUp !== null ? `${t.ex.topped}: ${s.toppedUp ? t.yes : t.no}` : '',
    s.body ? `${t.ex.body}: ${t.bodyNames[s.body]}` : '',
  ].filter(Boolean).join('\n');
}

export function exportTools(tools: Tools, t: Strings): string {
  return [
    `# ${t.ex.tools}`,
    ...tools.spoons.map((s) => `- ${t.ex.wand} ${s.name}: ${r(s.ml)} ml`),
    tools.staffMl ? `- ${t.ex.staff}: ${r(tools.staffMl)} ml` : '',
    ...tools.pots.map((p) => `- ${t.ex.pot} ${p.name}: ${t[p.type]}, ${p.diameter} x ${p.depth} cm`),
  ].filter(Boolean).join('\n');
}

/** Every chashu export ends with the local-rules line. */
export function exportChashu(c: ChashuPage, t: Strings): string {
  return [
    `# ${c.name}`,
    `${t.ex.method}: ${t[c.method]}, ${t[c.shape]}, ${r(c.thicknessCm)} cm`,
    // Guard for pages already in storage: never print a core or bath temperature below the minimum.
    c.targetC !== null && c.targetC >= MIN_TARGET_C ? `${t.ex.core}: ${r(c.targetC)}°C` : '',
    c.bathC !== null && c.bathC >= MIN_TARGET_C ? `${t.ex.bath}: ${r(c.bathC)}°C` : '',
    c.totalMin !== null ? `${t.ex.total}: ${Math.round(c.totalMin)} ${t.minutes}` : '',
    c.note,
    t.ex.localRules,
  ].filter(Boolean).join('\n');
}

export function exportOil(o: OilPage, t: Strings): string {
  return [`# ${o.name}`, `${t.oilKind}: ${t.oilKinds[o.kind]}`, `${t.oilMethod}: ${t.oilMethods[o.method]}`, `${t.oilAmount}: ${o.amountMl / 5} ${t.waves} (${o.amountMl} ml)`].join('\n');
}
