'use client';

import { useEffect, useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getClassChatHistory } from '@/app/actions/chatHistory';
import { MessageSquare, User, Bot, Clock, ChevronRight } from 'lucide-react';

interface ChatHistoryViewProps {
  classId: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface Conversation {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    name: string;
    email: string;
  };
  messages: Message[];
}

export function ChatHistoryView({ classId }: ChatHistoryViewProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    setLoading(true);
    const result = await getClassChatHistory(classId);
    if (result.success) {
      setConversations(result.data as Conversation[]);
    }
    setLoading(false);
  }, [classId]);

  useEffect(() => {
    loadConversations();
  }, [classId, loadConversations]);

  function toggleExpand(id: string) {
    setExpandedId(expandedId === id ? null : id);
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-neutral-200 shadow-sm p-12">
        <div className="flex flex-col items-center gap-3">
          <span className="loading loading-spinner loading-lg text-primary"></span>
          <p className="text-neutral-500 text-sm">Loading conversations...</p>
        </div>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-neutral-200 shadow-sm p-12">
        <div className="text-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <MessageSquare className="w-8 h-8 text-primary" />
          </div>
          <h3 className="text-xl font-semibold text-neutral-900 mb-2">No conversations yet</h3>
          <p className="text-neutral-500 text-sm">
            When students start chatting with class materials, their conversations will appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MessageSquare className="w-5 h-5 text-neutral-400" />
          <div>
            <h3 className="font-semibold text-neutral-900">Student Conversations</h3>
            <p className="text-sm text-neutral-500">
              {conversations.length} conversation{conversations.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {conversations.map((conv) => {
          const isExpanded = expandedId === conv.id;
          const messageCount = conv.messages.length;
          const firstUserMessage = conv.messages.find((m) => m.role === 'user')?.content || '';
          const preview = firstUserMessage.substring(0, 120) + (firstUserMessage.length > 120 ? '...' : '');

          return (
            <div
              key={conv.id}
              className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden"
            >
              {/* Summary View */}
              <div
                className="p-4 cursor-pointer hover:bg-neutral-50 transition-colors"
                onClick={() => toggleExpand(conv.id)}
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-primary" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-neutral-900">{conv.user.name}</span>
                      <span className="text-xs text-neutral-400">({conv.user.email})</span>
                      <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium ml-auto">
                        {messageCount} msg{messageCount !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <p className="text-sm text-neutral-600 line-clamp-2 mb-2">{preview}</p>
                    <div className="flex items-center gap-3 text-xs text-neutral-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Started {new Date(conv.createdAt).toLocaleDateString()}
                      </span>
                      <span>Last active {new Date(conv.updatedAt).toLocaleString()}</span>
                    </div>
                  </div>

                  <ChevronRight
                    className={`w-5 h-5 text-neutral-400 flex-shrink-0 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                  />
                </div>
              </div>

              {/* Expanded View - Full Conversation */}
              {isExpanded && (
                <div className="border-t border-neutral-100 bg-neutral-50">
                  <div className="p-5 space-y-4 max-h-[500px] overflow-y-auto">
                    {conv.messages.map((msg, idx) => (
                      <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                        {msg.role === 'assistant' && (
                          <>
                            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                              <Bot className="w-4 h-4 text-white" />
                            </div>
                            <div className="flex-1 max-w-3xl">
                              <p className="text-xs font-medium text-neutral-400 mb-1">AI Tutor</p>
                              <div className="bg-white rounded-xl px-4 py-3 border border-neutral-200 prose prose-sm max-w-none text-neutral-800">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                  {msg.content}
                                </ReactMarkdown>
                              </div>
                            </div>
                          </>
                        )}
                        {msg.role === 'user' && (
                          <>
                            <div className="flex-1 max-w-2xl">
                              <p className="text-xs font-medium text-neutral-400 mb-1 text-right">{conv.user.name}</p>
                              <div className="bg-primary text-white rounded-xl px-4 py-3">
                                <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                              </div>
                            </div>
                            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                              <User className="w-4 h-4 text-primary" />
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
