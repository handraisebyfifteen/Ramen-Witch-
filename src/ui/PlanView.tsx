import { useState } from 'react';
import { POT_MAX_FILL, PotType, Richness } from '../data/constants';
import { fitsPot, maxFillMl, potCapacityMl } from '../engine/pot';
import { hasRichness, planBatch, SOUP_KEYS, SoupKey } from '../engine/plan';
import { Strings } from '../i18n/strings';
import { fmtVolumeL, fmtWeightG, UnitSystem } from './format';

export function PlanView({ t, units }: { t: Strings; units: UnitSystem }) {
  const [soup, setSoup] = useState<SoupKey>('chicken_chintan');
  const [richness, setRichness] = useState<Richness>('standard');
  const [bowls, setBowls] = useState(10);
  const [bowlMl, setBowlMl] = useState(350);
  const [potType, setPotType] = useState<PotType>('stock');
  const [diameter, setDiameter] = useState(30);
  const [depth, setDepth] = useState(30);

  const richOk = hasRichness(soup) || soup === 'shellfish';
  const plan = planBatch(soup, richness, Math.max(1, bowls), Math.min(400, Math.max(300, bowlMl)));
  const cap = potCapacityMl(diameter, depth);
  const fit = fitsPot(potType, cap, plan.waterL * 1000);
  const ing = plan.ingredient;

  return (
    <section>
      <label>{t.soup}
        <select value={soup} onChange={(e) => setSoup(e.target.value as SoupKey)}>
          {SOUP_KEYS.map((k) => <option key={k} value={k}>{t.soups[k]}</option>)}
        </select>
      </label>
      {richOk && (
        <label>{t.richness}
          <select value={richness} onChange={(e) => setRichness(e.target.value as Richness)}>
            {soup === 'shellfish'
              ? (['light', 'standard'] as const).map((r) => <option key={r} value={r}>{t[r]}</option>)
              : (['light', 'standard', 'rich'] as const).map((r) => <option key={r} value={r}>{t[r]}</option>)}
          </select>
        </label>
      )}
      <label>{t.bowls}<input type="number" min={1} value={bowls} onChange={(e) => setBowls(+e.target.value)} /></label>
      <label>{t.brothPerBowl}<input type="number" min={300} max={400} step={10} value={bowlMl} onChange={(e) => setBowlMl(+e.target.value)} /></label>
      <label>{t.potType}
        <select value={potType} onChange={(e) => setPotType(e.target.value as PotType)}>
          {(Object.keys(POT_MAX_FILL) as PotType[]).map((p) => <option key={p} value={p}>{t[p]}</option>)}
        </select>
      </label>
      <label>{t.diameter}<input type="number" min={1} value={diameter} onChange={(e) => setDiameter(+e.target.value)} /></label>
      <label>{t.depth}<input type="number" min={1} value={depth} onChange={(e) => setDepth(+e.target.value)} /></label>

      <div className="card">
        <p>{t.finished}: <b>{fmtVolumeL(plan.finishedL, units)}</b></p>
        <p>{ing.kind === 'bones' ? t.bones : ing.kind === 'shellfish' ? t.shellOn : t.dashiMat}:{' '}
          <b>{fmtWeightG(ing.kind === 'dashi' ? ing.g : ing.kg * 1000, units)}</b></p>
        <p>{t.startWater}: <b>{fmtVolumeL(plan.waterL, units)}</b></p>
        {ing.kind === 'bones' && <p className="small">{t.coverNote}</p>}
        <p className="small">{fit.fits ? t.fits : fit.suggestion === 'two-batches' ? t.twoBatches : t.largerPot}
          {' '}({fmtVolumeL(maxFillMl(potType, cap) / 1000, units)})</p>
        {potType === 'pressure' && <p className="small">{t.pressureNote}</p>}
      </div>
      <p className="small">{t.tip}</p>
    </section>
  );
}
