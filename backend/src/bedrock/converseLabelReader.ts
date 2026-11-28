import {
  BedrockRuntimeClient,
  ConverseCommand,
  type ConverseCommandInput,
  type ConverseCommandOutput,
  type ImageFormat,
} from '@aws-sdk/client-bedrock-runtime';
import type { LabelMediaType } from '../../../schema/label-analysis.v1';
import { LABEL_SYSTEM_PROMPT, LABEL_USER_PROMPT } from '../analyze/prompt';
import { MODEL_OUTPUT_SCHEMA } from '../analyze/schema';
import { ModelReplyError, type LabelReader } from './labelReader';
import type { RequestFields } from './requestFields';

/** The one call this adapter makes. Tests pass a fake with the same shape. */
export interface ConverseClient {
  send(command: ConverseCommand): Promise<ConverseCommandOutput>;
}

export interface ConverseLabelReaderOptions {
  client: ConverseClient;
  /** Foundation model ID or inference profile ID, from BEDROCK_MODEL_ID. */
  modelId: string;
  /** 60 ingredients at about 100 tokens each fit in 8000. Thinking tokens count against it too. */
  maxTokens?: number;
  /** Model-specific fields from BEDROCK_REQUEST_FIELDS, such as the thinking setting. Sent only when set. */
  requestFields?: RequestFields;
}

const FORMATS: Record<LabelMediaType, ImageFormat> = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' };
const SCHEMA_JSON = JSON.stringify(MODEL_OUTPUT_SCHEMA);

/**
 * Bedrock Converse with Structured Outputs bound to label-analysis.v1.
 * No temperature or topP: current Claude models reject non-default sampling values, and the
 * schema already fixes the shape of the answer.
 * Only text blocks are read. A model that thinks returns reasoning blocks too; they are ignored.
 */
export function createConverseLabelReader({ client, modelId, maxTokens = 8000, requestFields }: ConverseLabelReaderOptions): LabelReader {
  return {
    modelId,
    async readLabel(image) {
      const command = new ConverseCommand({
        modelId,
        system: [{ text: LABEL_SYSTEM_PROMPT }],
        messages: [
          {
            role: 'user',
            content: [{ image: { format: FORMATS[image.mediaType], source: { bytes: image.bytes } } }, { text: LABEL_USER_PROMPT }],
          },
        ],
        inferenceConfig: { maxTokens },
        ...(requestFields ? { additionalModelRequestFields: requestFields as ConverseCommandInput['additionalModelRequestFields'] } : {}),
        outputConfig: {
          textFormat: {
            type: 'json_schema',
            structure: {
              jsonSchema: {
                name: 'label_analysis_v1',
                description: 'Suggestions read from one food label, for the user to confirm.',
                schema: SCHEMA_JSON,
              },
            },
          },
        },
      });
      const reply = await client.send(command);
      switch (reply.stopReason) {
        case 'end_turn':
          break;
        case 'max_tokens':
          throw new ModelReplyError('ModelReplyTruncated');
        case 'guardrail_intervened':
        case 'content_filtered':
          throw new ModelReplyError('ModelReplyRefused');
        default:
          throw new ModelReplyError('ModelReplyUnexpected');
      }
      const texts = (reply.output?.message?.content ?? []).flatMap((block) => (typeof block.text === 'string' ? [block.text] : []));
      if (texts.length !== 1 || texts[0].trim() === '') throw new ModelReplyError('ModelReplyEmpty');
      return texts[0];
    },
  };
}

/**
 * Real client. Structured Outputs compiles a grammar on the first call with a new schema, which
 * can take about 90 s (docs advise a read timeout of at least 120 s), so the timeout is long and
 * the Lambda timeout is set to match in the stack. One retry covers a brief throttle.
 */
export function createBedrockRuntimeClient(): BedrockRuntimeClient {
  return new BedrockRuntimeClient({
    maxAttempts: 2,
    requestHandler: { requestTimeout: 110_000, connectionTimeout: 5_000 },
  });
}
