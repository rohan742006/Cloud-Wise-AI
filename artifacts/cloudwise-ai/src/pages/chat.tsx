import { useState, useRef, useEffect } from 'react';
import { useGetChatHistory, useSendChatMessage, getGetChatHistoryQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { CloudLightning, Send, Loader2, User } from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export default function Chat() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const [input, setInput] = useState('');
  
  const { data: history, isLoading } = useGetChatHistory();
  const sendMutation = useSendChatMessage();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, sendMutation.isPending]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sendMutation.isPending) return;

    const messageContent = input.trim();
    setInput('');

    // Optimistically update cache to show user message immediately
    const tempId = Date.now();
    queryClient.setQueryData(getGetChatHistoryQueryKey(), (old: any) => {
      const messages = old || [];
      return [...messages, {
        id: tempId,
        userId: user?.id || 1,
        role: 'user',
        content: messageContent,
        createdAt: new Date().toISOString()
      }];
    });

    sendMutation.mutate({ data: { content: messageContent } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetChatHistoryQueryKey() });
      },
      onError: () => {
        // Remove optimistic message on error and restore input
        queryClient.invalidateQueries({ queryKey: getGetChatHistoryQueryKey() });
        setInput(messageContent);
      }
    });
  };

  return (
    <Card className="flex flex-col h-[calc(100vh-8rem)] max-h-[800px] border-border overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-card/80 backdrop-blur-sm flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
          <CloudLightning className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold">CloudWise Assistant</h3>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Online
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 bg-background/50" ref={scrollRef}>
        <div className="space-y-6 max-w-4xl mx-auto">
          {/* Welcome Message */}
          {(!history || history.length === 0) && !isLoading && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
                <CloudLightning className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-xl font-bold mb-2">How can I help optimize your cloud?</h2>
              <p className="text-muted-foreground max-w-md">
                I can analyze your spending, suggest architectural improvements, or help you plan a migration.
              </p>
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                <Button variant="outline" className="h-auto py-3 justify-start text-left whitespace-normal" onClick={() => setInput("What are my top 3 cost optimization opportunities?")}>
                  "What are my top 3 cost optimization opportunities?"
                </Button>
                <Button variant="outline" className="h-auto py-3 justify-start text-left whitespace-normal" onClick={() => setInput("Estimate the cost of migrating our database to AWS.")}>
                  "Estimate the cost of migrating our database to AWS."
                </Button>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="flex justify-center p-4"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : (
            history?.map((msg) => (
              <div key={msg.id} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <Avatar className="w-8 h-8 mt-1">
                    <AvatarFallback className="bg-primary/20 text-primary"><CloudLightning className="w-4 h-4" /></AvatarFallback>
                  </Avatar>
                )}
                
                <div className={`max-w-[80%] rounded-2xl px-5 py-3.5 text-sm ${
                  msg.role === 'user' 
                    ? 'bg-primary text-primary-foreground rounded-tr-sm' 
                    : 'bg-card border border-border text-foreground rounded-tl-sm shadow-sm'
                }`}>
                  <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                </div>

                {msg.role === 'user' && (
                  <Avatar className="w-8 h-8 mt-1">
                    <AvatarFallback className="bg-secondary text-secondary-foreground">
                      <User className="w-4 h-4" />
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))
          )}

          {sendMutation.isPending && (
            <div className="flex gap-4 justify-start">
              <Avatar className="w-8 h-8 mt-1">
                <AvatarFallback className="bg-primary/20 text-primary"><CloudLightning className="w-4 h-4" /></AvatarFallback>
              </Avatar>
              <div className="max-w-[80%] rounded-2xl px-5 py-3.5 text-sm bg-card border border-border rounded-tl-sm flex items-center gap-2">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="p-4 bg-card border-t border-border">
        <form onSubmit={handleSend} className="max-w-4xl mx-auto relative flex items-center">
          <Input 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask CloudWise AI anything..."
            className="pr-12 py-6 rounded-xl border-border bg-background focus-visible:ring-primary shadow-inner"
            disabled={sendMutation.isPending}
          />
          <Button 
            type="submit" 
            size="icon" 
            className="absolute right-2 h-10 w-10 rounded-lg transition-transform hover:scale-105"
            disabled={!input.trim() || sendMutation.isPending}
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
        <p className="text-center text-[10px] text-muted-foreground mt-2">
          AI can make mistakes. Consider verifying architectural decisions before applying.
        </p>
      </div>
    </Card>
  );
}