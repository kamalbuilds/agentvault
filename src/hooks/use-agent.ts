'use client';

import { useState, useEffect, useCallback } from 'react';
import type { AgentInfo } from '@/shared/types';

interface UseAgentReturn {
  agentInfo: AgentInfo | null;
  loading: boolean;
  error: string | null;
  register: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useAgent(): UseAgentReturn {
  const [agentInfo, setAgentInfo] = useState<AgentInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/agent');
      const data = await res.json();
      if (data.agent) setAgentInfo(data.agent);
    } catch {
      // silent fail on refresh
    }
  }, []);

  const register = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'AgentVault Guild Coordinator',
          description: 'DeFi Agent Guild Coordinator on HCS-10 - orchestrates agent hiring, task delegation, and multi-agent DeFi workflows on Hedera',
        }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else if (data.agent) {
        setAgentInfo(data.agent);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { agentInfo, loading, error, register, refresh };
}
