'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import type { ChatMessage, ChatResponse, AgentInfo, ToolResult } from '@/shared/types';

function AgentStatusBadge({ info }: { info: AgentInfo | null }) {
  if (!info) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-800 border border-zinc-700 text-xs text-zinc-400">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
        </span>
        Not Registered
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-950/50 border border-emerald-800/50 text-xs text-emerald-400">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
      </span>
      {info.accountId}
    </div>
  );
}

function ToolResultCard({ result }: { result: ToolResult }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="mt-2 rounded-lg border border-violet-800/30 bg-violet-950/20 p-3">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-xs text-violet-400 font-mono w-full text-left"
      >
        <svg className={`w-3 h-3 transition-transform ${expanded ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <span className="font-semibold">{result.tool}</span>
        <span className="text-zinc-500 ml-auto truncate max-w-[200px]">{result.summary}</span>
      </button>
      {expanded && (
        <pre className="mt-2 text-xs text-zinc-400 font-mono overflow-auto max-h-48 p-2 rounded bg-zinc-900/50">
          {JSON.stringify(result.result, null, 2)}
        </pre>
      )}
    </div>
  );
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`max-w-[80%] ${isUser ? 'order-2' : ''}`}>
        {!isUser && (
          <div className="flex items-center gap-2 mb-1">
            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span className="text-xs text-zinc-500 font-mono">AgentVault</span>
          </div>
        )}
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? 'bg-violet-600 text-white rounded-br-md'
              : 'bg-zinc-800 text-zinc-200 border border-zinc-700/50 rounded-bl-md'
          }`}
        >
          <p className="whitespace-pre-wrap">{msg.content}</p>
        </div>
        {msg.toolResults && msg.toolResults.length > 0 && (
          <div className="mt-1">
            {msg.toolResults.map((tr, i) => (
              <ToolResultCard key={i} result={tr} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AgentPanel({ info }: { info: AgentInfo | null }) {
  if (!info) return null;
  return (
    <div className="glass-card rounded-xl p-4 space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Agent Status</h3>
      <div className="space-y-2">
        {[
          { label: 'Account', value: info.accountId, color: 'text-emerald-400' },
          { label: 'Inbound Topic', value: info.inboundTopicId, color: 'text-cyan-400' },
          { label: 'Outbound Topic', value: info.outboundTopicId, color: 'text-violet-400' },
          { label: 'Protocol', value: 'HCS-10 OpenConvAI', color: 'text-zinc-300' },
        ].map(item => (
          <div key={item.label} className="flex justify-between items-center text-xs">
            <span className="text-zinc-500">{item.label}</span>
            <span className={`font-mono ${item.color}`}>{item.value}</span>
          </div>
        ))}
      </div>
      <div className="pt-2 border-t border-zinc-700/50">
        <a
          href={`https://hashscan.io/testnet/account/${info.accountId}`}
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
    </div>
  );
}

function QuickAction({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs text-zinc-300 transition-colors"
    >
      {label}
    </button>
  );
}

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [agentInfo, setAgentInfo] = useState<AgentInfo | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    fetch('/api/agent')
      .then(r => r.json())
      .then(data => { if (data.agent) setAgentInfo(data.agent); })
      .catch(() => {});
  }, []);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg: ChatMessage = { role: 'user', content: text.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text.trim(), history }),
      });

      const data: ChatResponse = await res.json();

      if (data.error) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${data.error}` }]);
      } else {
        const assistantMsg: ChatMessage = {
          role: 'assistant',
          content: data.message,
          toolResults: data.toolResults,
          agentInfo: data.agentInfo,
        };
        setMessages(prev => [...prev, assistantMsg]);
        if (data.agentInfo) setAgentInfo(data.agentInfo);
      }
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Connection error. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  }, [loading, messages]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-[#09090b]">
      {/* Header */}
      <header className="border-b border-zinc-800 px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-semibold gradient-text">AgentVault</h1>
            <p className="text-[10px] text-zinc-500">DeFi Agent Guild on Hedera HCS-10</p>
          </div>
        </div>
        <AgentStatusBadge info={agentInfo} />
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Chat Area */}
        <main className="flex-1 flex flex-col">
          <div className="flex-1 overflow-y-auto p-6">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600/20 to-cyan-500/20 border border-violet-500/20 flex items-center justify-center mb-6">
                  <svg className="w-8 h-8 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h2 className="text-xl font-semibold gradient-text mb-2">Welcome to AgentVault</h2>
                <p className="text-sm text-zinc-500 max-w-md mb-6">
                  Your DeFi Agent Guild Coordinator on Hedera. Register on HCS-10, discover agents, hire specialists, and orchestrate multi-agent DeFi workflows.
                </p>
                <div className="flex flex-wrap gap-2 justify-center">
                  <QuickAction label="Register Agent on HCS-10" onClick={() => sendMessage('Register me as an agent on HCS-10')} />
                  <QuickAction label="Find Agents in Registry" onClick={() => sendMessage('Search for agents in the HOL Registry')} />
                  <QuickAction label="Hire a DeFi Agent" onClick={() => sendMessage('I want to hire an agent for yield optimization')} />
                  <QuickAction label="Check Inbox" onClick={() => sendMessage('Check my inbox for connection requests')} />
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <MessageBubble key={i} msg={msg} />
            ))}

            {loading && (
              <div className="flex justify-start mb-4">
                <div className="bg-zinc-800 border border-zinc-700/50 rounded-2xl rounded-bl-md px-4 py-3">
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-violet-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-zinc-800 p-4">
            <div className="max-w-3xl mx-auto flex gap-3 items-end">
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask AgentVault to discover, hire, or coordinate agents..."
                rows={1}
                className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || loading}
                className="px-4 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white text-sm font-medium transition-colors shrink-0"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
          </div>
        </main>

        {/* Right Panel */}
        <aside className="w-72 border-l border-zinc-800 p-4 overflow-y-auto hidden lg:block">
          <AgentPanel info={agentInfo} />

          <div className={`${agentInfo ? 'mt-4' : ''} glass-card rounded-xl p-4`}>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">How It Works</h3>
            <ol className="space-y-3 text-xs text-zinc-500">
              {[
                { n: '1', color: 'bg-violet-900/50 text-violet-400', text: 'Register your agent on HCS-10 via the HOL Registry' },
                { n: '2', color: 'bg-cyan-900/50 text-cyan-400', text: 'Discover specialist agents (yield, risk, market analysis)' },
                { n: '3', color: 'bg-emerald-900/50 text-emerald-400', text: 'Hire agents via on-chain connection requests' },
                { n: '4', color: 'bg-amber-900/50 text-amber-400', text: 'Coordinate DeFi tasks with verifiable messaging' },
              ].map(item => (
                <li key={item.n} className="flex gap-2">
                  <span className={`shrink-0 w-5 h-5 rounded-full ${item.color} flex items-center justify-center text-[10px] font-bold`}>{item.n}</span>
                  <span>{item.text}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-4 glass-card rounded-xl p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">Built With</h3>
            <div className="flex flex-wrap gap-1.5">
              {['HCS-10', 'OpenConvAI', 'HOL Registry', 'Hedera', 'Next.js', 'OpenAI'].map(tag => (
                <span key={tag} className="px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-[10px] text-zinc-400">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
