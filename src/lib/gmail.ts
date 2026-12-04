import { z } from 'zod';
import { callIntegration } from './repository';

const statusSchema = z.object({
  connected: z.boolean(),
  connectedAt: z.string().optional(),
  email: z.string().optional(),
  problem: z.string().optional(),
});
// Drafts may be incomplete. The full transaction schema validates them when they are saved.
const draftSchema = z.object({
  date: z.string().optional(),
  merchant: z.string().optional(),
  amountPaise: z.number().int().optional(),
  kind: z.enum(['expense', 'income', 'refund', 'transfer', 'reimbursement']).optional(),
  categoryId: z.string().optional(),
  accountId: z.string().optional(),
  notes: z.string().optional(),
  source: z.literal('gmail'),
  sourceKey: z.string(),
});
const pageSchema = z.object({
  drafts: z.array(draftSchema),
  processed: z.number(),
  unresolved: z.number(),
  aiWarning: z.string().optional(),
  nextPageToken: z.string().nullable(),
});

export type GmailStatus = z.infer<typeof statusSchema>;
export type GmailSearch = { from: string; to: string; query: string; useAI: boolean };

export const fetchGmailStatus = async () =>
  statusSchema.parse(await callIntegration('gmail-status'));
export const fetchGmailAuthUrl = async () =>
  z.object({ url: z.url() }).parse(await callIntegration('gmail-connect')).url;
export const disconnectGmail = async () => {
  await callIntegration('gmail-disconnect');
};

// Caps one sync at 300 messages so a very wide date range stays bounded.
const maxPages = 30;
export const syncGmail = async (
  search: GmailSearch,
  startCursor: string | null,
  onProgress: (processed: number) => void,
  request: typeof callIntegration = callIntegration,
) => {
  const drafts: z.infer<typeof draftSchema>[] = [];
  let cursor = startCursor;
  let processed = 0;
  let unresolved = 0;
  let warning = '';
  let error: unknown = null;
  try {
    for (let page = 0; page < maxPages; page++) {
      const result = pageSchema.parse(await request('gmail-sync', { ...search, cursor }));
      drafts.push(...result.drafts);
      processed += result.processed;
      unresolved += result.unresolved;
      warning = result.aiWarning || warning;
      cursor = result.nextPageToken;
      onProgress(processed);
      if (!cursor) break;
    }
  } catch (caught) {
    // Earlier pages are still worth reviewing, so the failure is returned alongside them.
    if (!processed) throw caught;
    error = caught;
  }
  return { drafts, processed, unresolved, warning, cursor, error };
};
