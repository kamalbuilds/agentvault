import { z } from 'zod';

const envSchema = z.object({
  OPENAI_API_KEY: z.string().optional().default(''),
  HEDERA_ACCOUNT_ID: z.string().min(1),
  HEDERA_PRIVATE_KEY: z.string().min(1),
  HEDERA_NETWORK: z.string().default('testnet'),
  AGENT_ACCOUNT_ID: z.string().optional().default(''),
  AGENT_PRIVATE_KEY: z.string().optional().default(''),
  AGENT_INBOUND_TOPIC_ID: z.string().optional().default(''),
  AGENT_OUTBOUND_TOPIC_ID: z.string().optional().default(''),
});

export const env = envSchema.parse(process.env);

export const hasOpenAI = !!env.OPENAI_API_KEY;
export const hasAgentCredentials = !!(env.AGENT_ACCOUNT_ID && env.AGENT_PRIVATE_KEY && env.AGENT_INBOUND_TOPIC_ID);
