'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  getOrCreateConversation,
  sendChatMessage,
  getConversationMessages,
} from '@/app/actions/chat';
import { Loader2, Send, AlertCircle } from 'lucide-react';
import gsap from 'gsap';

interface ChatInterfaceProps {
  classId: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: Date;
  sources?: Array<{
    fileName: string;
    fileId: string;
    similarity: number;
  }>;
}

export function ChatInterface({ classId }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const initializeChat = useCallback(async () => {
    setLoading(true);
    setError(null);

    // Get or create conversation
    const convResult = await getOrCreateConversation(classId);
    if (!convResult.success) {
      setError(convResult.error);
      setLoading(false);
      return;
    }

    const convId = convResult.data.conversationId;
    setConversationId(convId);

    // Load existing messages
    const messagesResult = await getConversationMessages(convId);
    if (messagesResult.success) {
      setMessages(messagesResult.data.map(msg => ({
        ...msg,
        role: msg.role as 'user' | 'assistant',
      })));
    }

    setLoading(false);
  }, [classId]);

  useEffect(() => {
    initializeChat();
  }, [classId, initializeChat]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [input]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !conversationId || sending) return;

    const userMessage = input.trim();
    setInput('');
    setSending(true);
    setError(null);

    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    // Optimistically add user message
    const tempUserMessage: Message = {
      id: 'temp-' + Date.now(),
      role: 'user',
      content: userMessage,
      createdAt: new Date(),
    };
    setMessages((prev) => [...prev, tempUserMessage]);

    // Send message
    const result = await sendChatMessage(conversationId, userMessage);

    if (result.success) {
      // Replace temp message with real message and add AI response
      setMessages((prev) => {
        const withoutTemp = prev.filter((m) => m.id !== tempUserMessage.id);
        return [
          ...withoutTemp,
          { ...tempUserMessage, id: tempUserMessage.id.replace('temp-', '') },
          result.data as Message,
        ];
      });
    } else {
      setError(result.error);
      // Remove temp message on error
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMessage.id));
    }

    setSending(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  }

  function scrollToBottom() {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  // Animate new messages
  const lastMessageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (lastMessageRef.current && messages.length > 0) {
      gsap.fromTo(lastMessageRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }
      );
    }
  }, [messages.length]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full py-12">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-neutral-500 text-sm">Loading conversation...</p>
        </div>
      </div>
    );
  }

  if (error && !conversationId) {
    return (
      <div className="p-6 max-w-2xl mx-auto mt-8">
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <span className="text-red-700">{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-neutral-50">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full px-4">
            <div className="text-center max-w-md">
              <h3 className="text-xl font-semibold mb-2 text-neutral-900">How can I help you today?</h3>
              <p className="text-neutral-500 text-sm mb-6">
                Ask me anything about your class materials.
              </p>
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => setInput("Can you summarize the main concepts?")}
                  className="px-4 py-3 text-left rounded-lg border border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50 transition-all text-sm text-neutral-700"
                >
                  Summarize the main concepts
                </button>
                <button
                  onClick={() => setInput("Explain this topic in simple terms")}
                  className="px-4 py-3 text-left rounded-lg border border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50 transition-all text-sm text-neutral-700"
                >
                  Explain this topic simply
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-6">
            {messages.map((msg, index) => (
              <div
                key={msg.id}
                ref={index === messages.length - 1 ? lastMessageRef : null}
                className={`mb-6 ${msg.role === 'user' ? 'flex justify-end' : ''}`}
              >
                {msg.role === 'assistant' && (
                  <div className="max-w-2xl">
                    <div className="bg-white rounded-xl border border-neutral-200 p-4">
                      <div className="prose prose-sm max-w-none text-neutral-700 prose-headings:text-neutral-900 prose-a:text-primary">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-neutral-100">
                          <p className="text-xs text-neutral-500 mb-2">Sources</p>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.sources.map((source, idx) => (
                              <span key={idx} className="text-xs bg-neutral-100 text-neutral-600 px-2 py-1 rounded">
                                {source.fileName}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-neutral-400 mt-1.5">
                      {new Date(msg.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                )}
                {msg.role === 'user' && (
                  <div className="max-w-2xl ml-auto">
                    <div className="bg-primary text-white rounded-xl px-4 py-3">
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                    </div>
                    <p className="text-xs text-neutral-400 mt-1.5 text-right">
                      {new Date(msg.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="mb-6 max-w-2xl">
                <div className="bg-white rounded-xl border border-neutral-200 p-4">
                  <div className="flex items-center gap-2 text-neutral-500">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm">Thinking...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div className="border-t border-neutral-200 bg-white">
        <div className="max-w-3xl mx-auto px-4 py-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 flex items-center gap-2 text-sm">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
              <span className="text-red-700">{error}</span>
            </div>
          )}
          <form onSubmit={handleSend} className="relative">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask me anything about your class materials..."
              className="w-full px-4 py-3 pr-14 rounded-xl border border-neutral-200 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none bg-white text-neutral-900 placeholder:text-neutral-400 max-h-32 transition-all"
              disabled={sending}
              maxLength={2000}
              rows={1}
            />
            <button
              type="submit"
              className={`absolute right-2 bottom-2 p-2.5 rounded-lg transition-all ${
                !input.trim() || sending
                  ? 'bg-neutral-100 text-neutral-300 cursor-not-allowed'
                  : 'bg-primary text-white hover:bg-primary/90 shadow-sm'
              }`}
              disabled={!input.trim() || sending}
            >
              {sending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </form>
          <p className="text-xs text-neutral-400 mt-2 text-center">
            {input.length}/2000 • Press Enter to send, Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
}
