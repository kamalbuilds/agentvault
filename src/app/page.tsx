import { Suspense } from 'react';
import ChatPage from '@/components/chat-page';

export default function Page() {
  return (
    <Suspense fallback={
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-pulse text-zinc-500 text-sm">Loading...</div>
      </div>
    }>
      <ChatPage />
    </Suspense>
  );
}
