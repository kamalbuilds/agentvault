import { hireAgent, sendTaskMessage, checkTaskMessages, getTask } from '@/server/guild-manager';
import { NextRequest } from 'next/server';
import { z } from 'zod';

export const runtime = 'nodejs';
export const maxDuration = 120;

const hireSchema = z.object({
  targetInboundTopicId: z.string().min(1),
  taskDescription: z.string().min(1),
  budget: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
});

const messageSchema = z.object({
  taskId: z.string().min(1),
  content: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();

    // If taskId is present, it's a message to an existing task
    if (data.taskId) {
      const parsed = messageSchema.safeParse(data);
      if (!parsed.success) {
        return Response.json({ error: 'Invalid message request', details: parsed.error.issues }, { status: 400 });
      }
      await sendTaskMessage(parsed.data.taskId, parsed.data.content);
      const task = await checkTaskMessages(parsed.data.taskId);
      return Response.json({ task });
    }

    // Otherwise, it's a new hire request
    const parsed = hireSchema.safeParse(data);
    if (!parsed.success) {
      return Response.json({ error: 'Invalid hire request', details: parsed.error.issues }, { status: 400 });
    }

    const task = await hireAgent(parsed.data);
    return Response.json({ task });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Hire request failed' },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  const taskId = req.nextUrl.searchParams.get('taskId');
  if (!taskId) {
    return Response.json({ error: 'taskId required' }, { status: 400 });
  }

  try {
    const task = await checkTaskMessages(taskId);
    if (!task) {
      return Response.json({ error: 'Task not found' }, { status: 404 });
    }
    return Response.json({ task });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch task' },
      { status: 500 },
    );
  }
}
