export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  toolResults?: ToolResult[];
  agentInfo?: AgentInfo | null;
  timestamp?: string;
}

export interface ToolResult {
  tool: string;
  result: any;
  summary: string;
}

export interface AgentInfo {
  accountId: string;
  inboundTopicId: string;
  outboundTopicId: string;
  operatorId: string;
}

export interface ChatResponse {
  message: string;
  agentInfo: AgentInfo | null;
  toolResults: ToolResult[];
  connections: any[];
  error?: string;
}
