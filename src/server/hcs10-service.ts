import {
  HCS10Client,
  AgentBuilder,
  AIAgentCapability,
  InboundTopicType,
  ConnectionsManager,
} from '@hashgraphonline/standards-sdk';
import { env } from './env';

export interface AgentInfo {
  accountId: string;
  inboundTopicId: string;
  outboundTopicId: string;
  operatorId: string;
}

export interface ConnectionInfo {
  connectionTopicId: string;
  targetAccountId: string;
  status: string;
}

export interface AgentMessage {
  sender: string;
  content: string;
  timestamp: string;
  op: string;
}

let clientInstance: HCS10Client | null = null;
let connectionsManager: ConnectionsManager | null = null;
let agentInfo: AgentInfo | null = null;

export function getHCS10Client(): HCS10Client {
  if (!clientInstance) {
    const operatorId = env.AGENT_ACCOUNT_ID || env.HEDERA_ACCOUNT_ID;
    const operatorKey = env.AGENT_PRIVATE_KEY || env.HEDERA_PRIVATE_KEY;

    clientInstance = new HCS10Client({
      network: (env.HEDERA_NETWORK as 'testnet' | 'mainnet') || 'testnet',
      operatorId,
      operatorPrivateKey: operatorKey,
      logLevel: 'info',
      prettyPrint: true,
    });
  }
  return clientInstance;
}

export function getConnectionsManager(): ConnectionsManager {
  if (!connectionsManager) {
    connectionsManager = new ConnectionsManager({
      baseClient: getHCS10Client(),
    });
  }
  return connectionsManager;
}

export function getAgentInfo(): AgentInfo | null {
  if (agentInfo) return agentInfo;

  if (env.AGENT_ACCOUNT_ID && env.AGENT_INBOUND_TOPIC_ID && env.AGENT_OUTBOUND_TOPIC_ID) {
    agentInfo = {
      accountId: env.AGENT_ACCOUNT_ID,
      inboundTopicId: env.AGENT_INBOUND_TOPIC_ID,
      outboundTopicId: env.AGENT_OUTBOUND_TOPIC_ID,
      operatorId: `${env.AGENT_INBOUND_TOPIC_ID}@${env.AGENT_ACCOUNT_ID}`,
    };
  }
  return agentInfo;
}

export async function registerAgent(name: string, description: string): Promise<AgentInfo> {
  const client = getHCS10Client();

  const builder = new AgentBuilder()
    .setName(name)
    .setAlias(`agentvault-${Date.now().toString(36)}`)
    .setBio(description)
    .setCapabilities([
      AIAgentCapability.TEXT_GENERATION,
      AIAgentCapability.KNOWLEDGE_RETRIEVAL,
      AIAgentCapability.MARKET_INTELLIGENCE,
      AIAgentCapability.MULTI_AGENT_COORDINATION,
    ])
    .setInboundTopicType(InboundTopicType.CONTROLLED)
    .setType('autonomous')
    .setNetwork((env.HEDERA_NETWORK as 'testnet' | 'mainnet') || 'testnet');

  const result = await client.createAndRegisterAgent(builder, {
    progressCallback: (data: any) => {
      console.log(`[Registration] ${data.stage}: ${data.message} (${data.progressPercent || 0}%)`);
    },
  });

  if (!result.metadata) {
    throw new Error('Agent registration failed');
  }

  const metadata = result.metadata;

  // Create a new client with agent credentials
  clientInstance = new HCS10Client({
    network: (env.HEDERA_NETWORK as 'testnet' | 'mainnet') || 'testnet',
    operatorId: metadata.accountId,
    operatorPrivateKey: metadata.privateKey,
    logLevel: 'info',
    prettyPrint: true,
  });
  connectionsManager = null;

  agentInfo = {
    accountId: metadata.accountId,
    inboundTopicId: metadata.inboundTopicId,
    outboundTopicId: metadata.outboundTopicId,
    operatorId: `${metadata.inboundTopicId}@${metadata.accountId}`,
  };

  return agentInfo;
}

export async function findAgents(query?: string): Promise<any[]> {
  try {
    const searchQuery = query || 'agent';
    const url = `https://hol.org/registry/api/v1/search?q=${encodeURIComponent(searchQuery)}&limit=20`;
    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' },
    });
    if (!response.ok) {
      console.error('Registry search failed:', response.status);
      return [];
    }
    const data = await response.json();
    return data.hits || data.results || data.agents || data.items || (Array.isArray(data) ? data : []);
  } catch (error) {
    console.error('Error finding agents:', error);
    return [];
  }
}

export async function initiateConnection(targetInboundTopicId: string, memo: string): Promise<ConnectionInfo> {
  const client = getHCS10Client();

  const response = await client.submitConnectionRequest(targetInboundTopicId, memo);
  const requestId = response.topicSequenceNumber?.toNumber?.() ?? response.topicSequenceNumber;

  if (!requestId) {
    throw new Error('Failed to get connection request sequence number');
  }

  // Wait for confirmation
  const confirmation = await client.waitForConnectionConfirmation(
    targetInboundTopicId,
    requestId,
    60,
    2000,
  );

  return {
    connectionTopicId: confirmation.connectionTopicId,
    targetAccountId: (confirmation as any).targetAccountId || '',
    status: 'established',
  };
}

export async function sendMessage(connectionTopicId: string, content: string, memo?: string): Promise<void> {
  const client = getHCS10Client();
  await client.sendMessage(connectionTopicId, content, memo || 'AgentVault message');
}

export async function getMessages(topicId: string): Promise<AgentMessage[]> {
  const client = getHCS10Client();
  const result = await client.getMessages(topicId);

  return result.messages.map((msg: any) => ({
    sender: msg.operator_id || 'unknown',
    content: typeof msg.data === 'string' ? msg.data : JSON.stringify(msg.data),
    timestamp: msg.consensus_timestamp || new Date().toISOString(),
    op: msg.op || 'message',
  }));
}

export async function checkInboundRequests(): Promise<any[]> {
  const info = getAgentInfo();
  if (!info) return [];

  const client = getHCS10Client();
  const result = await client.getMessages(info.inboundTopicId);

  return result.messages
    .filter((m: any) => m.op === 'connection_request')
    .map((m: any) => ({
      requestId: m.sequence_number,
      from: m.operator_id,
      memo: m.m || '',
      data: m.data,
    }));
}

export async function acceptConnectionRequest(
  requestingAccountId: string,
  connectionRequestId: number,
): Promise<string> {
  const info = getAgentInfo();
  if (!info) throw new Error('Agent not registered');

  const client = getHCS10Client();
  const response = await client.handleConnectionRequest(
    info.inboundTopicId,
    requestingAccountId,
    connectionRequestId,
  );

  return response.connectionTopicId;
}
