import { describe, expect, it } from 'vitest';
import { parseRequestFields } from '../src/bedrock/requestFields';

describe('bedrockRequestFields / BEDROCK_REQUEST_FIELDS', () => {
  it('unset or empty means no additional fields', () => {
    for (const raw of [undefined, null, '', '{}', {}]) expect(parseRequestFields(raw), JSON.stringify(raw)).toBeUndefined();
  });

  it('accepts thinking and output_config and reasoning, as an object (cdk.json) or a JSON string (environment, -c)', () => {
    const fields = { thinking: { type: 'between_tools' } };
    expect(parseRequestFields(fields)).toEqual(fields);
    expect(parseRequestFields(JSON.stringify(fields))).toEqual(fields);
    const both = { thinking: { type: 'adaptive' }, output_config: { effort: 'low' } };
    expect(parseRequestFields(both)).toEqual(both);
    const kimi = { reasoning: { effort: 'low' } };
    expect(parseRequestFields(kimi)).toEqual(kimi);
  });

  it('returns a copy, so later edits to the input do not reach the request', () => {
    const fields = { thinking: { type: 'between_tools' } };
    const parsed = parseRequestFields(fields)!;
    fields.thinking.type = 'adaptive';
    expect(parsed).toEqual({ thinking: { type: 'between_tools' } });
  });

  it('refuses anything else with a plain message', () => {
    expect(() => parseRequestFields('not json')).toThrow(/JSON object/);
    expect(() => parseRequestFields('[1]')).toThrow(/JSON object/);
    expect(() => parseRequestFields(42)).toThrow(/JSON object/);
    expect(() => parseRequestFields({ anthropic_beta: ['x'] })).toThrow(/may only set thinking, output_config, reasoning; got "anthropic_beta"/);
    expect(() => parseRequestFields({ temperature: 0 })).toThrow(/got "temperature"/);
    expect(() => parseRequestFields({ thinking: 'between_tools' })).toThrow(/thinking" must be an object/);
    expect(() => parseRequestFields({ thinking: { type: 'x'.repeat(1000) } })).toThrow(/at most 1000/);
  });
});
