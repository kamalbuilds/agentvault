import { getAgentInfo, initiateConnection, sendMessage, getMessages, type ConnectionInfo } from './hcs10-service';

export interface GuildMember {
  name: string;
  role: string;
  accountId?: string;
  inboundTopicId?: string;
  connectionTopicId?: string;
  status: 'available' | 'hired' | 'working' | 'completed';
  specialty: string[];
  reputation: number;
}

export interface HireRequest {
  targetInboundTopicId: string;
  taskDescription: string;
  budget?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
}

export interface ActiveTask {
  id: string;
  hiredAgent: string;
  connectionTopicId: string;
  taskDescription: string;
  status: 'connecting' | 'negotiating' | 'in_progress' | 'completed' | 'failed';
  messages: { from: string; content: string; timestamp: string }[];
  createdAt: string;
}

// In-memory state for active tasks and guild members
const activeTasks: Map<string, ActiveTask> = new Map();
const guildMembers: GuildMember[] = [
  {
    name: 'YieldHunter',
    role: 'Yield Optimizer',
    status: 'available',
    specialty: ['yield-farming', 'liquidity-mining', 'defi-strategies'],
    reputation: 92,
  },
  {
    name: 'RiskSentinel',
    role: 'Risk Analyst',
    status: 'available',
    specialty: ['risk-assessment', 'portfolio-analysis', 'smart-contract-audit'],
    reputation: 88,
  },
  {
    name: 'MarketOracle',
    role: 'Market Intelligence',
    status: 'available',
    specialty: ['price-analysis', 'trend-prediction', 'sentiment-analysis'],
    reputation: 85,
  },
  {
    name: 'ArbitrageBot',
    role: 'Arbitrage Specialist',
    status: 'available',
    specialty: ['cross-dex-arbitrage', 'flash-loans', 'mev-protection'],
    reputation: 90,
  },
];

export function getGuildMembers(): GuildMember[] {
  return guildMembers;
}

export function getActiveTasks(): ActiveTask[] {
  return Array.from(activeTasks.values());
}

export function getTask(taskId: string): ActiveTask | undefined {
  return activeTasks.get(taskId);
}

export async function hireAgent(request: HireRequest): Promise<ActiveTask> {
  const info = getAgentInfo();
  if (!info) throw new Error('Agent not registered. Register on HCS-10 first.');

  const taskId = `task-${Date.now().toString(36)}`;

  const task: ActiveTask = {
    id: taskId,
    hiredAgent: request.targetInboundTopicId,
    connectionTopicId: '',
    taskDescription: request.taskDescription,
    status: 'connecting',
    messages: [],
    createdAt: new Date().toISOString(),
  };

  activeTasks.set(taskId, task);

  try {
    // Initiate HCS-10 connection
    const connection: ConnectionInfo = await initiateConnection(
      request.targetInboundTopicId,
      `AgentVault hiring request: ${request.taskDescription.slice(0, 100)}`,
    );

    task.connectionTopicId = connection.connectionTopicId;
    task.status = 'negotiating';
    task.messages.push({
      from: 'system',
      content: `Connection established. Topic: ${connection.connectionTopicId}`,
      timestamp: new Date().toISOString(),
    });

    // Send the task description as first message
    await sendMessage(
      connection.connectionTopicId,
      JSON.stringify({
        type: 'hire_request',
        task: request.taskDescription,
        budget: request.budget || 'negotiable',
        priority: request.priority,
        from: info.accountId,
      }),
      'AgentVault hire request',
    );

    task.messages.push({
      from: info.accountId,
      content: `Task sent: ${request.taskDescription}`,
      timestamp: new Date().toISOString(),
    });

    return task;
  } catch (error) {
    task.status = 'failed';
    task.messages.push({
      from: 'system',
      content: `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      timestamp: new Date().toISOString(),
    });
    return task;
  }
}

export async function sendTaskMessage(taskId: string, content: string): Promise<void> {
  const task = activeTasks.get(taskId);
  if (!task) throw new Error('Task not found');
  if (!task.connectionTopicId) throw new Error('No connection established');

  const info = getAgentInfo();
  if (!info) throw new Error('Agent not registered');

  await sendMessage(task.connectionTopicId, content, 'AgentVault task message');

  task.messages.push({
    from: info.accountId,
    content,
    timestamp: new Date().toISOString(),
  });
}

export async function checkTaskMessages(taskId: string): Promise<ActiveTask> {
  const task = activeTasks.get(taskId);
  if (!task) throw new Error('Task not found');
  if (!task.connectionTopicId) return task;

  try {
    const messages = await getMessages(task.connectionTopicId);
    // Update task messages from on-chain data
    for (const msg of messages) {
      const exists = task.messages.some(m => m.timestamp === msg.timestamp && m.content === msg.content);
      if (!exists) {
        task.messages.push({
          from: msg.sender,
          content: msg.content,
          timestamp: msg.timestamp,
        });
      }
    }
  } catch {
    // may fail if topic is new
  }

  return task;
}
