import { cn } from '@/utils/cn';
import type { AssistantMessage } from './AssistantTypes';

interface ChatMessageProps {
  message: AssistantMessage;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.sender === 'user';

  return (
    <div className={cn('flex flex-col gap-1', isUser ? 'items-end' : 'items-start')}>
      <div
        className={cn(
          'max-w-[88%] rounded-md px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm',
          isUser
            ? 'bg-forest text-white'
            : 'border border-hairline bg-sand-light text-charcoal',
        )}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>
        {message.toolsUsed && message.toolsUsed.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1 border-t border-hairline/70 pt-1.5">
            {message.toolsUsed.map((tool) => (
              <span
                key={tool}
                className="rounded border border-hairline bg-white px-1.5 py-0.5 font-mono-data text-[10px] text-forest"
              >
                {tool}
              </span>
            ))}
          </div>
        )}
      </div>
      <span className="font-mono-data text-[10px] text-charcoal-muted">{message.timestamp}</span>
    </div>
  );
}
