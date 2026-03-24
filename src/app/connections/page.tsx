'use client';

import { useState, useEffect, useCallback } from 'react';
import type { AgentInfo } from '@/shared/types';

interface Connection {
  connectionTopicId: string;
  targetAccountId: string;
  status: string;
  lastMessage?: string;
  timestamp?: string;
}

function ConnectionCard({ conn, onMessage }: { conn: Connection; onMessage: (topicId: string) => void }) {
  return (
    <div className="glass-card rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-600/30 to-emerald-500/30 border border-cyan-500/20 flex items-center justify-center">
            <svg className="w-4 h-4 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-mono text-zinc-200">{conn.targetAccountId || 'Unknown'}</p>
            <p className="text-[10px] text-zinc-500 font-mono">Topic: {conn.connectionTopicId}</p>
          </div>
        </div>
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
          conn.status === 'established' ? 'bg-emerald-900/50 text-emerald-400 border border-emerald-700/30' :
          conn.status === 'pending' ? 'bg-amber-900/50 text-amber-400 border border-amber-700/30' :
          'bg-zinc-800 text-zinc-400 border border-zinc-700'
        }`}>
          {conn.status}
        </span>
      </div>
      {conn.lastMessage && (
        <p className="text-xs text-zinc-400 mb-3 truncate">{conn.lastMessage}</p>
      )}
      <div className="flex gap-2">
        <button
          onClick={() => onMessage(conn.connectionTopicId)}
          className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs text-zinc-300 transition-colors"
        >
          Send Message
        </button>
        <button
          onClick={() => window.location.href = `/?msg=${encodeURIComponent(`Check messages on connection ${conn.connectionTopicId}`)}`}
          className="px-3 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/20 text-xs text-violet-400 transition-colors"
        >
          View
        </button>
      </div>
    </div>
  );
}

export default function ConnectionsPage() {
  const [agentInfo, setAgentInfo] = useState<AgentInfo | null>(null);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [inboxRequests, setInboxRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectTarget, setConnectTarget] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const agentRes = await fetch('/api/agent');
      const agentData = await agentRes.json();
      if (agentData.agent) setAgentInfo(agentData.agent);

      // Fetch connections
      const connRes = await fetch('/api/connections');
      const connData = await connRes.json();
      setConnections(connData.connections || []);
      setInboxRequests(connData.inboxRequests || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleConnect = async () => {
    if (!connectTarget.trim()) return;
    window.location.href = `/?msg=${encodeURIComponent(`Hire agent with inbound topic ${connectTarget}`)}`;
  };

  const handleMessage = (topicId: string) => {
    const msg = prompt('Enter message to send:');
    if (!msg) return;
    window.location.href = `/?msg=${encodeURIComponent(`Send message "${msg}" on connection ${topicId}`)}`;
  };

  if (!agentInfo && !loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600/20 to-cyan-500/20 border border-violet-500/20 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-zinc-200 mb-2">Register First</h2>
          <p className="text-sm text-zinc-500 mb-4">You need to register your agent on HCS-10 before managing connections.</p>
          <button
            onClick={() => window.location.href = '/?msg=Register%20agent%20on%20HCS-10'}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm text-white font-medium transition-colors"
          >
            Register Agent
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold gradient-text mb-2">Connections</h1>
          <p className="text-sm text-zinc-500">Manage your HCS-10 agent connections and message channels</p>
        </div>

        {/* New Connection */}
        <div className="glass-card rounded-xl p-4 mb-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">New Connection</h3>
          <div className="flex gap-3">
            <input
              type="text"
              value={connectTarget}
              onChange={e => setConnectTarget(e.target.value)}
              placeholder="Enter target agent's inbound topic ID (e.g. 0.0.123456)"
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
            <button
              onClick={handleConnect}
              disabled={!connectTarget.trim()}
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-sm text-white font-medium transition-colors"
            >
              Connect
            </button>
          </div>
        </div>

        {/* Inbox */}
        {inboxRequests.length > 0 && (
          <div className="mb-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">Incoming Requests ({inboxRequests.length})</h3>
            <div className="space-y-3">
              {inboxRequests.map((req, i) => (
                <div key={i} className="glass-card rounded-xl p-4 border-amber-500/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-mono text-zinc-200">{req.from || 'Unknown'}</p>
                      <p className="text-xs text-zinc-500">{req.memo || 'Connection request'}</p>
                    </div>
                    <button
                      onClick={() => window.location.href = `/?msg=${encodeURIComponent(`Accept connection request from ${req.from}`)}`}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs text-white font-medium transition-colors"
                    >
                      Accept
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Connections */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
            Active Connections ({connections.length})
          </h3>
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map(i => (
                <div key={i} className="glass-card rounded-xl p-4 animate-pulse">
                  <div className="h-4 w-48 bg-zinc-800 rounded mb-2" />
                  <div className="h-3 w-32 bg-zinc-800 rounded" />
                </div>
              ))}
            </div>
          ) : connections.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-zinc-500 text-sm">No active connections yet. Discover agents and connect to get started.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {connections.map((conn, i) => (
                <ConnectionCard key={i} conn={conn} onMessage={handleMessage} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
