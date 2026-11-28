import { LABEL_ANALYSIS_PROMPT, LABEL_RESULT_SCHEMA } from './schema.mjs';
import { parseStructuredResult } from './validation.mjs';

async function loadBedrockSdk() {
  return import('@aws-sdk/client-bedrock-runtime');
}

function responseText(response) {
  const blocks = response?.output?.message?.content;
  if (!Array.isArray(blocks)) throw new Error('Bedrock response has no message content');
  const textBlocks = blocks.filter((block) => typeof block?.text === 'string');
  if (textBlocks.length !== 1) throw new Error('Bedrock response must contain one structured text block');
  return textBlocks[0].text;
}

export async function invokeBedrock(
  { imageBytes, format, modelId },
  { loadSdk = loadBedrockSdk, client } = {},
) {
  const { BedrockRuntimeClient, ConverseCommand } = await loadSdk();
  const bedrockClient = client ?? new BedrockRuntimeClient({});
  const command = new ConverseCommand({
    modelId,
    messages: [
      {
        role: 'user',
        content: [
          { image: { format, source: { bytes: imageBytes } } },
          { text: LABEL_ANALYSIS_PROMPT },
        ],
      },
    ],
    inferenceConfig: {
      maxTokens: 4096,
      temperature: 0,
    },
    outputConfig: {
      textFormat: {
        type: 'json_schema',
        structure: {
          jsonSchema: {
            name: 'ramen_witch_label_analysis_v1',
            description: 'Review-only generic food-label extraction',
            schema: JSON.stringify(LABEL_RESULT_SCHEMA),
          },
        },
      },
    },
  });
  const response = await bedrockClient.send(command);
  return parseStructuredResult(responseText(response));
}
