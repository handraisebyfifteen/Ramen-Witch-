import type { LabelMediaType } from '../../../schema/label-analysis.v1';

/**
 * The port between the label domain and a model. The domain hands over image bytes and gets
 * back the model's raw text; it parses and validates that text itself, so any model or API that
 * can return JSON for the label-analysis.v1 schema can sit behind this interface.
 */
export interface LabelReader {
  /** Shown in logs only. */
  readonly modelId: string;
  readLabel(image: { bytes: Uint8Array; mediaType: LabelMediaType }): Promise<string>;
}

/** The model returned no usable text. `name` is the identifier that gets logged; there is no message. */
export class ModelReplyError extends Error {
  constructor(name: 'ModelReplyEmpty' | 'ModelReplyTruncated' | 'ModelReplyRefused' | 'ModelReplyUnexpected') {
    super(name);
    this.name = name;
  }
}
