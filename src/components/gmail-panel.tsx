import { Mail } from 'lucide-react';
import type { useGmail } from '@/hooks/use-gmail';
import type { StorageMode } from '@/lib/repository';
import { ErrorNotice } from './ui';

type Gmail = ReturnType<typeof useGmail>;

const connectedOn = (value: string) =>
  new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' });

const describeStatus = ({ data, isError }: Gmail['status']) => {
  if (isError) return 'Could not check the Gmail connection.';
  if (!data) return 'Checking Gmail connection…';
  if (!data.connected) return 'Gmail is not connected.';
  if (data.problem) return `Gmail connection needs attention. ${data.problem}`;
  return `Connected to ${data.email}${data.connectedAt ? ` since ${connectedOn(data.connectedAt)}` : ''}.`;
};

export const GmailPanel = ({
  gmail,
  mode,
  aiEnabled,
  disabled,
  syncBlocked,
  onSync,
  onDisconnect,
}: {
  gmail: Gmail;
  mode: StorageMode;
  aiEnabled: boolean;
  disabled: boolean;
  syncBlocked: boolean;
  onSync: () => void;
  onDisconnect: () => void;
}) => {
  const cloud = mode === 'cloud';
  const unavailable = !cloud || disabled;
  const { search, updateSearch } = gmail;
  return (
    <>
      <p className="text-sm text-muted">
        Connect read-only Gmail access to import bank alerts and receipts. Your Gmail connection is
        separate from your login.
      </p>
      {cloud && (
        <p className="notice" role="status">
          {describeStatus(gmail.status)}
        </p>
      )}
      <ErrorNotice error={gmail.status.error ?? gmail.connect.error} />
      <div className="flex flex-wrap gap-3">
        <button
          className="button secondary"
          disabled={unavailable}
          onClick={() => gmail.connect.mutate()}
        >
          <Mail size={16} />
          {gmail.status.data?.connected ? 'Reconnect Gmail' : 'Connect Gmail'}
        </button>
        <button className="text-link" disabled={unavailable} onClick={onDisconnect}>
          Disconnect
        </button>
      </div>
      {!cloud && (
        <p className="notice">
          Sign in with Google in Settings to use Gmail. Local statement uploads work without an
          account.
        </p>
      )}
      <div className="grid grid-cols-2 gap-4">
        <label className="field">
          From
          <input
            type="date"
            value={search.from}
            onChange={(event) => updateSearch({ from: event.target.value })}
          />
        </label>
        <label className="field">
          Through
          <input
            type="date"
            value={search.to}
            onChange={(event) => updateSearch({ to: event.target.value })}
          />
        </label>
      </div>
      <label className="field">
        Optional Gmail filter
        <input
          value={search.query}
          onChange={(event) => updateSearch({ query: event.target.value })}
          placeholder="from:alerts@axis.bank.in"
        />
        <small className="text-muted">Leave blank for the built-in bank and merchant filter.</small>
      </label>
      {cloud && aiEnabled && (
        <label className="check-label">
          <input
            type="checkbox"
            checked={search.useAI}
            disabled={disabled}
            onChange={(event) => updateSearch({ useAI: event.target.checked })}
          />
          Send alerts that rules could not parse to Gemini
        </label>
      )}
      <button className="button primary" disabled={unavailable || syncBlocked} onClick={onSync}>
        {gmail.sync.isPending ? 'Checking messages…' : gmail.cursor ? 'Load more' : 'Sync emails'}
      </button>
    </>
  );
};
