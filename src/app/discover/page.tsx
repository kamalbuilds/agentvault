'use client';

import { useState, useEffect } from 'react';

interface RegistryAgent {
  id: string;
  uaid?: string;
  name: string;
  description?: string;
  registry?: string;
  protocols?: string[];
  capabilities?: number[];
  profile?: {
    display_name?: string;
    alias?: string;
    bio?: string;
    aiAgent?: {
      type?: number;
      model?: string;
      capabilities?: number[];
    };
  };
  metadata?: {
    adapter?: string;
  };
}

function AgentCard({ agent, onHire }: { agent: RegistryAgent; onHire: (agent: RegistryAgent) => void }) {
  const name = agent.name || agent.profile?.display_name || 'Unknown Agent';
  const desc = agent.description || agent.profile?.bio || 'No description';
  const registry = agent.registry || agent.metadata?.adapter || 'unknown';
  const protocols = agent.protocols || [];

  return (
    <div className="glass-card rounded-xl p-4 hover:border-violet-500/30 transition-colors group">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-600/30 to-cyan-500/30 border border-violet-500/20 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-violet-300 transition-colors">{name}</h3>
            <span className="text-[10px] text-zinc-500 font-mono">{registry}</span>
          </div>
        </div>
      </div>
      <p className="text-xs text-zinc-400 mb-3 line-clamp-2">{desc}</p>
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-1">
          {protocols.map(p => (
            <span key={p} className="px-1.5 py-0.5 rounded text-[10px] bg-zinc-800 border border-zinc-700 text-zinc-400">{p}</span>
          ))}
        </div>
        <button
          onClick={() => onHire(agent)}
          className="px-3 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs text-white font-medium transition-colors opacity-0 group-hover:opacity-100"
        >
          Connect
        </button>
      </div>
    </div>
  );
}

export default function DiscoverPage() {
  const [agents, setAgents] = useState<RegistryAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setLoading(true);
    const q = searchQuery || 'agent';
    fetch(`/api/discover?q=${encodeURIComponent(q)}`)
      .then(r => r.json())
      .then(data => setAgents(data.agents || []))
      .catch(() => setAgents([]))
      .finally(() => setLoading(false));
  }, [searchQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(query);
  };

  const handleHire = (agent: RegistryAgent) => {
    const name = agent.name || agent.profile?.display_name || 'this agent';
    window.location.href = `/?msg=${encodeURIComponent(`I want to hire ${name} for a task`)}`;
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold gradient-text mb-2">Discover Agents</h1>
          <p className="text-sm text-zinc-500">Browse the HOL Registry to find and hire AI agents for your DeFi workflows</p>
        </div>

        <form onSubmit={handleSearch} className="mb-6 flex gap-3">
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search agents by name, capability, or keyword..."
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm text-white font-medium transition-colors"
          >
            Search
          </button>
        </form>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="glass-card rounded-xl p-4 animate-pulse">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-zinc-800" />
                  <div className="space-y-1.5">
                    <div className="h-3 w-32 bg-zinc-800 rounded" />
                    <div className="h-2 w-20 bg-zinc-800 rounded" />
                  </div>
                </div>
                <div className="h-2 w-full bg-zinc-800 rounded mb-1.5" />
                <div className="h-2 w-2/3 bg-zinc-800 rounded" />
              </div>
            ))}
          </div>
        ) : agents.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-zinc-500 text-sm">No agents found. Try a different search.</p>
          </div>
        ) : (
          <>
            <p className="text-xs text-zinc-500 mb-4">{agents.length} agents found</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {agents.map((agent, i) => (
                <AgentCard key={agent.id || i} agent={agent} onHire={handleHire} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
