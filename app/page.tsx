'use client';

import { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

interface Action {
  id: number;
  task: string;
  owner: string | null;
  details: string;
  timestamp: number;
}

interface Utterance {
  speaker: string;
  text: string;
}

export default function Home() {
  const [utterances, setUtterances] = useState<Utterance[]>([]);
  const [actions, setActions] = useState<Action[]>([]);
  const [input, setInput] = useState('');
  const utterancesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<any>(null);

  useEffect(() => {
    socketRef.current = io('http://localhost:3001');
    
    socketRef.current.on('actions', (data: Action[]) => {
      setActions(data);
    });

    socketRef.current.on('utterance', (data: Utterance) => {
      setUtterances(prev => [...prev, data]);
    });

    socketRef.current.on('action-new', (action: Action) => {
      setActions(prev => [...prev, action]);
    });

    socketRef.current.on('action-update', (action: Action) => {
      setActions(prev => prev.map(a => a.id === action.id ? action : a));
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  useEffect(() => {
    utterancesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [utterances]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    
    const match = input.match(/^(.+?):\s*(.+)$/);
    if (match) {
      socketRef.current?.emit('utterance', {
        speaker: match[1].trim(),
        text: match[2].trim()
      });
    } else {
      socketRef.current?.emit('utterance', {
        speaker: 'Unknown',
        text: input.trim()
      });
    }
    setInput('');
  };

  return (
    <div className="flex h-screen">
      <div className="w-1/2 border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">Meeting Transcript</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {utterances.map((u, i) => (
            <div key={i} className="text-sm">
              <span className="font-medium">{u.speaker}:</span> {u.text}
            </div>
          ))}
          <div ref={utterancesEndRef} />
        </div>
        <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Speaker: utterance"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-400"
          />
        </form>
      </div>
      
      <div className="w-1/2 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">Action Items</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {actions.length === 0 ? (
            <div className="text-sm text-gray-500">No actions detected yet</div>
          ) : (
            <div className="space-y-3">
              {actions.map((action) => (
                <div key={action.id} className="border border-gray-200 rounded p-3 text-sm">
                  <div className="font-medium mb-1">{action.task}</div>
                  <div className="text-gray-600 text-xs mb-1">{action.details}</div>
                  {action.owner && (
                    <div className="text-xs text-gray-500">Owner: {action.owner}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

