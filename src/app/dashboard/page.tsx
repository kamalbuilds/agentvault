'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import type { AgentInfo } from '@/shared/types';

interface GuildMember {
  name: string;
  role: string;
  status: string;
  specialty: string[];
  reputation: number;
}

interface DashboardData {
  agentInfo: AgentInfo | null;
  registryCount: number;
  guildMembers: GuildMember[];
  activeTasks: number;
  completedTasks: number;
  inboxCount: number;
}

function StatCard({ label, value, icon, color, href }: { label: string; value: string | number; icon: string; color: string; href?: string }) {
  const content = (
    <div className={`glass-card rounded-xl p-4 ${href ? 'hover:border-violet-500/30 cursor-pointer' : ''} transition-colors`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-zinc-500 uppercase tracking-wider">{label}</span>
        <svg className={`w-4 h-4 ${color}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={icon} />
        </svg>
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  );
  if (href) return <Link href={href}>{content}</Link>;
  return content;
}

function GuildMemberCard({ member }: { member: GuildMember }) {
  const statusColors: Record<string, string> = {
    available: 'bg-emerald-900/50 text-emerald-400 border-emerald-700/30',
    hired: 'bg-violet-900/50 text-violet-400 border-violet-700/30',
    working: 'bg-cyan-900/50 text-cyan-400 border-cyan-700/30',
    completed: 'bg-zinc-800 text-zinc-400 border-zinc-700',
  };

  return (
    <div className="flex items-center justify-between py-3 border-b border-zinc-800/50 last:border-0">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600/30 to-cyan-500/30 border border-violet-500/20 flex items-center justify-center text-xs font-bold text-violet-400">
          {member.name.charAt(0)}
        </div>
        <div>
          <p className="text-sm font-medium text-zinc-200">{member.name}</p>
          <p className="text-[10px] text-zinc-500">{member.role}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex gap-1">
          {member.specialty.slice(0, 2).map(s => (
            <span key={s} className="px-1.5 py-0.5 rounded text-[10px] bg-zinc-800 border border-zinc-700 text-zinc-400">{s}</span>
          ))}
        </div>
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${statusColors[member.status] || statusColors.available}`}>
          {member.status}
        </span>
        <div className="flex items-center gap-1">
          <svg className="w-3 h-3 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
          <span className="text-[10px] text-amber-400 font-mono">{member.reputation}</span>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData>({
    agentInfo: null, registryCount: 0, guildMembers: [], activeTasks: 0, completedTasks: 0, inboxCount: 0,
  });
  const [registering, setRegistering] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [agentRes, registryRes, guildRes, connRes] = await Promise.all([
        fetch('/api/agent'),
        fetch('/api/discover?q=agent'),
        fetch('/api/guild'),
        fetch('/api/connections'),
      ]);
      const [agentData, registryData, guildData, connData] = await Promise.all([
        agentRes.json(), registryRes.json(), guildRes.json(), connRes.json(),
      ]);

      setData({
        agentInfo: agentData.agent || null,
        registryCount: (registryData.agents || []).length,
        guildMembers: guildData.members || [],
        activeTasks: guildData.stats?.activeTasks || 0,
        completedTasks: guildData.stats?.completedTasks || 0,
        inboxCount: (connData.inboxRequests || []).length,
      });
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
      const result = await res.json();
      if (result.agent) {
        setData(prev => ({ ...prev, agentInfo: result.agent }));
      }
    } catch {
      // error
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold gradient-text mb-2">Dashboard</h1>
          <p className="text-sm text-zinc-500">Monitor your agent, guild members, and network activity</p>
        </div>

        {/* Agent Status */}
        <div className="glass-card rounded-xl p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-zinc-200">Agent Status</h2>
            {data.agentInfo ? (
              <span className="flex items-center gap-2 text-xs text-emerald-400">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                Online on HCS-10
              </span>
            ) : (
              <span className="text-xs text-amber-400">Not Registered</span>
            )}
          </div>

          {data.agentInfo ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Account ID', value: data.agentInfo.accountId, color: 'text-emerald-400' },
                { label: 'Inbound Topic', value: data.agentInfo.inboundTopicId, color: 'text-cyan-400' },
                { label: 'Outbound Topic', value: data.agentInfo.outboundTopicId, color: 'text-violet-400' },
                { label: 'Protocol', value: 'HCS-10 OpenConvAI', color: 'text-zinc-300' },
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

          {data.agentInfo && (
            <div className="mt-3 pt-3 border-t border-zinc-700/50 flex gap-4">
              <a
                href={`https://hashscan.io/testnet/account/${data.agentInfo.accountId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1"
              >
                View on HashScan
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
              <a
                href={`https://hashscan.io/testnet/topic/${data.agentInfo.inboundTopicId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
              >
                View Inbound Topic
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatCard label="Registry Agents" value={data.registryCount} icon="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" color="text-violet-400" href="/discover" />
          <StatCard label="Guild Members" value={data.guildMembers.length} icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" color="text-cyan-400" />
          <StatCard label="Active Tasks" value={data.activeTasks} icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" color="text-emerald-400" />
          <StatCard label="Inbox" value={data.inboxCount} icon="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" color="text-amber-400" href="/connections" />
        </div>

        {/* Guild Members */}
        <div className="glass-card rounded-xl p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-zinc-200">Guild Members</h2>
            <Link href="/discover" className="text-xs text-violet-400 hover:text-violet-300">
              Discover More
            </Link>
          </div>
          {data.guildMembers.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4 text-center">Loading guild data...</p>
          ) : (
            <div>
              {data.guildMembers.map(member => (
                <GuildMemberCard key={member.name} member={member} />
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Chat with Agent', href: '/', color: 'from-violet-600/20 to-violet-500/10 border-violet-500/20 text-violet-400' },
            { label: 'Discover Agents', href: '/discover', color: 'from-cyan-600/20 to-cyan-500/10 border-cyan-500/20 text-cyan-400' },
            { label: 'View Connections', href: '/connections', color: 'from-emerald-600/20 to-emerald-500/10 border-emerald-500/20 text-emerald-400' },
            { label: 'HOL Registry', href: 'https://hol.org/registry', color: 'from-amber-600/20 to-amber-500/10 border-amber-500/20 text-amber-400' },
          ].map(action => (
            <Link
              key={action.label}
              href={action.href}
              target={action.href.startsWith('http') ? '_blank' : undefined}
              className={`rounded-xl p-4 bg-gradient-to-br ${action.color} border text-center text-sm font-medium hover:opacity-80 transition-opacity`}
            >
              {action.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
