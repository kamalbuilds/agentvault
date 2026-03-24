import { getAgentInfo, checkInboundRequests } from '@/server/hcs10-service';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const info = getAgentInfo();
    if (!info) {
      return Response.json({ connections: [], inboxRequests: [] });
    }

    let inboxRequests: any[] = [];
    try {
      inboxRequests = await checkInboundRequests();
    } catch {
      // may fail if no messages yet
    }

    return Response.json({
      connections: [], // connections are managed in memory during the session
      inboxRequests,
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch connections' },
      { status: 500 },
    );
  }
}
