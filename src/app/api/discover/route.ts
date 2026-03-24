import { findAgents } from '@/server/hcs10-service';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get('q') || 'agent';
    const agents = await findAgents(q);
    return Response.json({ agents });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to search agents' },
      { status: 500 },
    );
  }
}
