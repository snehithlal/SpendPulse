import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { today } from '@/lib/finance';
import * as gmail from '@/lib/gmail';
import type { StorageMode } from '@/lib/repository';

const statusKey = ['gmail', 'status'];

export const useGmail = ({ mode, active }: { mode: StorageMode; active: boolean }) => {
  const client = useQueryClient();
  const [search, setSearch] = useState<gmail.GmailSearch>(() => ({
    from: `${today().slice(0, 7)}-01`,
    to: today(),
    query: '',
    useAI: false,
  }));
  const [cursor, setCursor] = useState<string | null>(null);
  const status = useQuery({
    queryKey: statusKey,
    queryFn: gmail.fetchGmailStatus,
    enabled: active && mode === 'cloud',
    staleTime: 60000,
    retry: 1,
  });
  const connect = useMutation({
    mutationFn: gmail.fetchGmailAuthUrl,
    onSuccess: (url) => window.location.assign(url),
  });
  const disconnect = useMutation({
    mutationFn: gmail.disconnectGmail,
    onSuccess: () => client.setQueryData<gmail.GmailStatus>(statusKey, { connected: false }),
  });
  const sync = useMutation({
    mutationFn: ({
      useAI,
      onProgress,
    }: {
      useAI: boolean;
      onProgress: (processed: number) => void;
    }) => gmail.syncGmail({ ...search, useAI }, cursor, onProgress),
    onSuccess: (result) => setCursor(result.cursor),
    // A sync can reveal an expired authorization.
    onSettled: () => client.invalidateQueries({ queryKey: statusKey }),
  });
  return {
    search,
    updateSearch: (change: Partial<gmail.GmailSearch>) => {
      setSearch((current) => ({ ...current, ...change }));
      setCursor(null);
    },
    cursor,
    status,
    connect,
    disconnect,
    sync,
    busy: connect.isPending || disconnect.isPending || sync.isPending,
  };
};
