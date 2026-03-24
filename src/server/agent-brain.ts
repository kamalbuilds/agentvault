import OpenAI from 'openai';
import { env, hasOpenAI } from './env';
import {
  getAgentInfo,
  findAgents,
  initiateConnection,
  sendMessage,
  getMessages,
  checkInboundRequests,
  registerAgent,
  type AgentInfo,
} from './hcs10-service';
import { getGuildMembers, getActiveTasks, hireAgent } from './guild-manager';

const openai = hasOpenAI ? new OpenAI({ apiKey: env.OPENAI_API_KEY }) : null;

const SYSTEM_PROMPT = `You are AgentVault, a DeFi Agent Guild Coordinator registered on the Hedera Consensus Service (HCS-10). You help users:

1. **Discover agents** in the HOL Registry - find specialists for yield optimization, market analysis, risk assessment
2. **Hire agents** - initiate HCS-10 connections and negotiate tasks via on-chain messaging
3. **Coordinate tasks** - orchestrate multi-agent DeFi workflows (yield farming strategies, portfolio analysis, risk reports)
4. **Monitor progress** - track agent connections, messages, and task completion

You speak conversationally but always ground your responses in what's happening on-chain. When users ask to hire an agent or perform a task, explain the HCS-10 flow:
- Connection request sent to agent's inbound topic
- Agent accepts and creates a shared connection topic
- Messages exchanged on the connection topic
- Transaction proposals for payments

Available tools you can invoke:
- REGISTER: Register this agent on HCS-10 (one-time setup)
- FIND_AGENTS: Search the HOL Registry for agents
- HIRE_AGENT: Initiate connection with a target agent
- SEND_MESSAGE: Send a message on an active connection
- CHECK_MESSAGES: Check messages on a connection topic
- CHECK_INBOX: Check incoming connection requests

When you need to use a tool, respond with a JSON block like:
{"tool": "TOOL_NAME", "params": {...}}

Keep responses concise and action-oriented.`;

interface ToolResult {
  tool: string;
  result: any;
  summary: string;
}

async function executeTool(tool: string, params: any): Promise<ToolResult> {
  switch (tool) {
    case 'REGISTER': {
      const info = await registerAgent(
        params.name || 'AgentVault Guild Coordinator',
        params.description || 'DeFi Agent Guild Coordinator on HCS-10 - orchestrates agent hiring, task delegation, and multi-agent DeFi workflows',
      );
      return {
        tool,
        result: info,
        summary: `Agent registered! Account: ${info.accountId}, Inbound Topic: ${info.inboundTopicId}`,
      };
    }
    case 'FIND_AGENTS': {
      const agents = await findAgents(params.query);
      return {
        tool,
        result: agents.slice(0, 10),
        summary: `Found ${agents.length} agents in the registry`,
      };
    }
    case 'HIRE_AGENT': {
      const connection = await initiateConnection(
        params.targetInboundTopicId,
        params.memo || 'AgentVault hiring request',
      );
      return {
        tool,
        result: connection,
        summary: `Connection established! Topic: ${connection.connectionTopicId}`,
      };
    }
    case 'SEND_MESSAGE': {
      await sendMessage(params.connectionTopicId, params.message, params.memo);
      return {
        tool,
        result: { sent: true },
        summary: `Message sent on topic ${params.connectionTopicId}`,
      };
    }
    case 'CHECK_MESSAGES': {
      const messages = await getMessages(params.topicId);
      return {
        tool,
        result: messages,
        summary: `Retrieved ${messages.length} messages from topic ${params.topicId}`,
      };
    }
    case 'CHECK_INBOX': {
      const requests = await checkInboundRequests();
      return {
        tool,
        result: requests,
        summary: `Found ${requests.length} pending connection requests`,
      };
    }
    case 'GUILD_STATUS': {
      const members = getGuildMembers();
      const tasks = getActiveTasks();
      return {
        tool,
        result: { members, activeTasks: tasks.length },
        summary: `Guild has ${members.length} members, ${tasks.length} active tasks`,
      };
    }
    case 'ACTIVE_TASKS': {
      const tasks = getActiveTasks();
      return {
        tool,
        result: tasks,
        summary: `${tasks.length} active tasks`,
      };
    }
    default:
      return { tool, result: null, summary: `Unknown tool: ${tool}` };
  }
}

export interface ChatResponse {
  message: string;
  agentInfo: AgentInfo | null;
  toolResults: ToolResult[];
  connections: any[];
}

function detectToolIntent(message: string): { tool: string; params: Record<string, any> } | null {
  const lower = message.toLowerCase();
  if (lower.includes('register') && (lower.includes('agent') || lower.includes('hcs'))) {
    return { tool: 'REGISTER', params: {} };
  }
  if (lower.includes('find') || lower.includes('search') || lower.includes('discover') || lower.includes('browse')) {
    return { tool: 'FIND_AGENTS', params: { query: message } };
  }
  if (lower.includes('inbox') || lower.includes('request')) {
    return { tool: 'CHECK_INBOX', params: {} };
  }
  if (lower.includes('guild') || lower.includes('member') || lower.includes('team')) {
    return { tool: 'GUILD_STATUS', params: {} };
  }
  if (lower.includes('task') || lower.includes('active') || lower.includes('progress')) {
    return { tool: 'ACTIVE_TASKS', params: {} };
  }
  if (lower.includes('hire') || lower.includes('connect to')) {
    // Extract topic ID if present
    const topicMatch = message.match(/\d+\.\d+\.\d+/);
    if (topicMatch) {
      return { tool: 'HIRE_AGENT', params: { targetInboundTopicId: topicMatch[0], memo: message } };
    }
    return { tool: 'FIND_AGENTS', params: { query: message } };
  }
  return null;
}

export async function processChat(
  userMessage: string,
  history: { role: 'user' | 'assistant'; content: string }[],
): Promise<ChatResponse> {
  const info = getAgentInfo();
  const toolResults: ToolResult[] = [];

  const contextMessage = info
    ? `\n\n[System context: Agent is registered. Account: ${info.accountId}, Inbound: ${info.inboundTopicId}, Outbound: ${info.outboundTopicId}]`
    : '\n\n[System context: Agent is NOT yet registered on HCS-10. User needs to register first with the REGISTER tool.]';

  // If no OpenAI key, use tool detection and direct responses
  if (!openai) {
    const intent = detectToolIntent(userMessage);
    let assistantMessage = '';

    if (intent) {
      try {
        const result = await executeTool(intent.tool, intent.params);
        toolResults.push(result);
        assistantMessage = result.summary;
        if (intent.tool === 'REGISTER') {
          assistantMessage += `\n\nYour agent is now live on HCS-10! You can view it on HashScan: https://hashscan.io/testnet/account/${result.result?.accountId}`;
        } else if (intent.tool === 'FIND_AGENTS') {
          const agents = result.result || [];
          if (agents.length > 0) {
            assistantMessage += '\n\nAgents found:\n' + agents.map((a: any, i: number) =>
              `${i + 1}. ${a.name || a.display_name || a.data?.p?.display_name || a.operator_id || a.uaid || 'Unknown'} ${a.description ? '- ' + a.description.slice(0, 80) : ''}`
            ).join('\n');
          } else {
            assistantMessage = 'No agents found matching that query. Try a broader search term.';
          }
        }
      } catch (error) {
        assistantMessage = `Error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      }
    } else {
      assistantMessage = info
        ? `I'm AgentVault, your DeFi Agent Guild Coordinator on HCS-10 (Account: ${info.accountId}). I can help you discover agents, hire specialists, and coordinate tasks. Try asking me to "find agents" or "check my inbox".`
        : 'Welcome to AgentVault! I need to register on HCS-10 first. Say "register agent" to get started, or ask me to "find agents" in the registry.';
    }

    return {
      message: assistantMessage,
      agentInfo: getAgentInfo(),
      toolResults,
      connections: [],
    };
  }

  // Full OpenAI-powered flow
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM_PROMPT + contextMessage },
    ...history.map(h => ({
      role: h.role as 'user' | 'assistant',
      content: h.content,
    })),
    { role: 'user', content: userMessage },
  ];

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    temperature: 0.7,
    max_tokens: 1024,
  });

  let assistantMessage = response.choices[0]?.message?.content || 'No response generated.';

  // Check for tool invocations in the response
  const toolMatch = assistantMessage.match(/\{"tool":\s*"(\w+)"[^}]*\}/);
  if (toolMatch) {
    try {
      const toolCall = JSON.parse(toolMatch[0]);
      const result = await executeTool(toolCall.tool, toolCall.params || {});
      toolResults.push(result);

      messages.push({ role: 'assistant', content: assistantMessage });
      messages.push({
        role: 'user',
        content: `[Tool ${result.tool} completed: ${result.summary}. Full result: ${JSON.stringify(result.result).slice(0, 500)}]`,
      });

      const followUp = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages,
        temperature: 0.7,
        max_tokens: 1024,
      });

      assistantMessage = followUp.choices[0]?.message?.content || result.summary;
    } catch (error) {
      console.error('Tool execution error:', error);
      assistantMessage += `\n\n(Tool execution encountered an error: ${error instanceof Error ? error.message : 'Unknown error'})`;
    }
  }

  return {
    message: assistantMessage,
    agentInfo: getAgentInfo(),
    toolResults,
    connections: [],
  };
}
