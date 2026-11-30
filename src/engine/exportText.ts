// Plain-text export of Recipe Book pages, in the app language. Never prints personal or location
// information (no region name, no user name).
import { SaltLevel } from '../data/constants';
import { Strings } from '../i18n/strings';
import { ChashuPage, OilPage, Session, SoupPage, TarePage, Tools } from '../store/types';
import { MIN_TARGET_C } from './chashu';
import { pointsPerWave, tareSalinity } from './salinity';
import { BEEF_ROAST_REGIONS } from '../data/meatRegions';
import { resolveIngredientMetadata } from '../data/tareIngredients';
import { effectiveTareType } from './circle';
import { densityInUse } from './density';
import { oilTeaspoons } from './oil';

const r = (v: number, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toString();

export function tarePageSalinity(p: TarePage): number {
  return tareSalinity(p.ingredients, p.finalG ?? undefined);
}

/** Uses the page's calibrated density when it has one (bedrock-label-reader R4.3). */
export function pageWaveRise(p: TarePage, soupPct = 0, bowlG = 350): number {
  return pointsPerWave(5 * densityInUse(p.type, p.density).gPerMl, bowlG, tarePageSalinity(p), soupPct);
}

function densityLine(p: TarePage, t: Strings): string {
  const d = densityInUse(p.type, p.density);
  return d.source === 'calibrated'
    ? t.ex.densityMeasured(r(d.gPerMl, 3), r(d.calibration.volumeMl), r(d.calibration.weightG), d.calibration.measuredOn)
    : t.ex.densityFallback(r(d.gPerMl, 2));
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
    densityLine(p, t),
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
    tools.circulatingBath ? `- ${t.circulatingBathTool}` : '',
    ...tools.pots.map((p) => `- ${t.ex.pot} ${p.name}: ${t[p.type]}, ${p.diameter} x ${p.depth} cm`),
  ].filter(Boolean).join('\n');
}


function safeChashuTarget(c: ChashuPage): boolean {
  if (c.targetC === null) return false;
  if (c.targetC >= MIN_TARGET_C) return true;
  return c.meat === 'beef' && c.beefStyle === 'roast' && c.beefRoastConfirmed === true && c.shape === 'block' && c.method !== 'nibuta'
    && BEEF_ROAST_REGIONS.US?.lines.some((line) => line.tempC === c.targetC && line.holdSec === c.holdSec) === true;
}
/** Beef is roast only (owner, 2026-11-30), so its oven method is roast beef, not yakibuta. */
export function chashuMethodName(method: ChashuPage['method'], meat: ChashuPage['meat'], t: Strings): string {
  return meat === 'beef' && method === 'yakibuta' ? t.roastBeef : t[method];
}
/** Every chashu export ends with the local-rules line. */
export function exportChashu(c: ChashuPage, t: Strings): string {
  return [
    `# ${c.name}`,
    `${t.meat}: ${t.meats[c.meat ?? 'pork']}`,
    c.meat === 'beef' && c.beefStyle ? `${t.beefStyle}: ${t.beefStyles[c.beefStyle]}` : '',
    `${t.ex.method}: ${[chashuMethodName(c.method, c.meat, t), t[c.shape], c.massG !== undefined ? `${r(c.massG, 0)} g` : c.thicknessCm !== undefined ? `${r(c.thicknessCm)} cm` : ''].filter(Boolean).join(', ')}`,
    // Guard for pages already in storage: never print a core or bath temperature below the minimum.
    safeChashuTarget(c) ? `${t.ex.core}: ${r(c.targetC as number)}°C` : '',
    c.holdSec !== null && c.holdSec !== undefined ? `${t.holdTime}: ${r(c.holdSec / 60, 1)} ${t.minutes}` : '',
    safeChashuTarget(c) && c.bathC !== null && c.bathC === (c.targetC ?? 0) + 1 ? `${t.ex.bath}: ${r(c.bathC)}°C` : '',
    c.totalMin !== null ? `${t.ex.total}: ${Math.round(c.totalMin)} ${t.minutes}` : '',
    c.note,
    t.ex.localRules,
  ].filter(Boolean).join('\n');
}

export function exportOil(o: OilPage, t: Strings): string {
  return [`# ${o.name}`, `${t.oilKind}: ${t.oilKinds[o.kind]}`, `${t.oilMethod}: ${t.oilMethods[o.method]}`, `${t.oilAmount}: ${o.amountMl} ml${o.amountMl > 0 ? ` (${t.teaspoons(oilTeaspoons(o.amountMl))})` : ''}`, `${t.oilFinish}: ${t.oilFinishes[o.finish ?? 'floated']}`].join('\n');
}
