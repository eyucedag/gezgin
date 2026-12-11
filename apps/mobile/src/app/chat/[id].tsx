import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ErrorState, LoadingState } from '../../components/ui';
import { useConversationWith } from '../../features/messages/api';
import { ChatView } from '../../features/messages/ChatView';
import { errorKey } from '../../lib/errors';

/** One chat. `id` is a conversation id, or "new" with `user` (and `name`) when starting from a profile. */
export default function Chat() {
  const params = useLocalSearchParams<{ id: string; user?: string; name?: string }>();
  const isNew = params.id === 'new';
  const existing = useConversationWith(isNew ? params.user : undefined);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const conversationId = !isNew ? params.id : (existing.data ?? createdId ?? undefined);
  if (isNew && existing.isPending) return <LoadingState />;
  if (isNew && existing.isError) return <ErrorState messageKey={errorKey(existing.error)} onRetry={() => void existing.refetch()} />;
  return <ChatView conversationId={conversationId} newWith={isNew ? params.user : undefined} newName={params.name} onCreated={setCreatedId} />;
}

