'use client';

import { useState, useEffect, useCallback } from 'react';
import type { AgentInfo } from '@/shared/types';

interface DashboardStats {
  registryAgentCount: number;
  connectionCount: number;
  inboxCount: number;
}

function StatCard({ label, value, icon, color }: { label: string; value: string | number; icon: string; color: string }) {
  return (
    <div className="glass-card rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-zinc-500 uppercase tracking-wider">{label}</span>
        <svg className={`w-4 h-4 ${color}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={icon} />
        </svg>
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

export default function DashboardPage() {
  const [agentInfo, setAgentInfo] = useState<AgentInfo | null>(null);
  const [stats, setStats] = useState<DashboardStats>({ registryAgentCount: 0, connectionCount: 0, inboxCount: 0 });
  const [registering, setRegistering] = useState(false);
  const [activity, setActivity] = useState<string[]>([]);

  const fetchData = useCallback(async () => {
    try {
      const [agentRes, registryRes, connRes] = await Promise.all([
        fetch('/api/agent'),
        fetch('/api/discover?q=agent'),
        fetch('/api/connections'),
      ]);
      const agentData = await agentRes.json();
      const registryData = await registryRes.json();
      const connData = await connRes.json();

      if (agentData.agent) setAgentInfo(agentData.agent);
      setStats({
        registryAgentCount: (registryData.agents || []).length,
        connectionCount: (connData.connections || []).length,
        inboxCount: (connData.inboxRequests || []).length,
      });

      const log: string[] = [];
      if (agentData.agent) log.push(`Agent registered: ${agentData.agent.accountId}`);
      log.push(`Registry indexed: ${(registryData.agents || []).length} agents discoverable`);
      if ((connData.inboxRequests || []).length > 0) log.push(`${connData.inboxRequests.length} pending connection requests`);
      setActivity(log);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleRegister = async () => {
    setRegistering(true);
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'AgentVault Guild Coordinator', description: 'DeFi Agent Guild Coordinator on HCS-10' }),
      });
      const data = await res.json();
      if (data.agent) {
        setAgentInfo(data.agent);
        setActivity(prev => [`Agent registered: ${data.agent.accountId}`, ...prev]);
      }
    } catch {
      // error
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold gradient-text mb-2">Dashboard</h1>
          <p className="text-sm text-zinc-500">Monitor your agent status, connections, and network activity</p>
        </div>

        {/* Agent Status */}
        <div className="glass-card rounded-xl p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-zinc-200">Agent Status</h2>
            {agentInfo ? (
              <span className="flex items-center gap-2 text-xs text-emerald-400">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                Online
              </span>
            ) : (
              <span className="text-xs text-amber-400">Not Registered</span>
            )}
          </div>

          {agentInfo ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Account ID', value: agentInfo.accountId, color: 'text-emerald-400' },
                { label: 'Inbound Topic', value: agentInfo.inboundTopicId, color: 'text-cyan-400' },
                { label: 'Outbound Topic', value: agentInfo.outboundTopicId, color: 'text-violet-400' },
                { label: 'Protocol', value: 'HCS-10', color: 'text-zinc-300' },
              ].map(item => (
                <div key={item.label}>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1">{item.label}</p>
                  <p className={`text-xs font-mono ${item.color} truncate`}>{item.value}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-sm text-zinc-400 mb-3">Register your agent to start discovering and hiring other agents.</p>
              <button
                onClick={handleRegister}
                disabled={registering}
                className="px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-700 text-sm text-white font-medium transition-colors"
              >
                {registering ? 'Registering on HCS-10...' : 'Register Agent'}
              </button>
            </div>
          )}

          {agentInfo && (
            <div className="mt-3 pt-3 border-t border-zinc-700/50">
              <a
                href={`https://hashscan.io/testnet/account/${agentInfo.accountId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1"
              >
                View on HashScan
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <StatCard
            label="Registry Agents"
            value={stats.registryAgentCount}
            icon="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            color="text-violet-400"
          />
          <StatCard
            label="Connections"
            value={stats.connectionCount}
            icon="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101"
            color="text-cyan-400"
          />
          <StatCard
            label="Inbox"
            value={stats.inboxCount}
            icon="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            color="text-emerald-400"
          />
        </div>

        {/* Activity Feed */}
        <div className="glass-card rounded-xl p-5">
          <h2 className="text-sm font-semibold text-zinc-200 mb-4">Activity</h2>
          {activity.length === 0 ? (
            <p className="text-xs text-zinc-500">No activity yet. Register your agent to get started.</p>
          ) : (
            <div className="space-y-3">
              {activity.map((item, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="mt-1 w-1.5 h-1.5 rounded-full bg-violet-500 shrink-0" />
                  <p className="text-xs text-zinc-400">{item}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
