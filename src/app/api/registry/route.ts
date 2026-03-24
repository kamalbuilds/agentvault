import { findAgents } from '@/server/hcs10-service';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const agents = await findAgents();
    return Response.json({ agents });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch agents' },
      { status: 500 },
    );
  }
}
