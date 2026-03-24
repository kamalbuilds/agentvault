import { getAgentInfo, registerAgent } from '@/server/hcs10-service';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function GET() {
  try {
    const info = getAgentInfo();
    return Response.json({
      registered: !!info,
      agent: info,
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to get agent info' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    const info = await registerAgent(
      data.name || 'AgentVault Guild Coordinator',
      data.description || 'DeFi Agent Guild Coordinator on Hedera HCS-10',
    );

    return Response.json({
      registered: true,
      agent: info,
    });
  } catch (error) {
    console.error('Registration error:', error);
    return Response.json(
      { error: error instanceof Error ? error.message : 'Registration failed' },
      { status: 500 },
    );
  }
}
