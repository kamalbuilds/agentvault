import { getGuildMembers, getActiveTasks } from '@/server/guild-manager';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const members = getGuildMembers();
    const tasks = getActiveTasks();

    return Response.json({
      members,
      tasks,
      stats: {
        totalMembers: members.length,
        activeTasks: tasks.filter(t => t.status === 'in_progress' || t.status === 'negotiating').length,
        completedTasks: tasks.filter(t => t.status === 'completed').length,
      },
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch guild data' },
      { status: 500 },
    );
  }
}
