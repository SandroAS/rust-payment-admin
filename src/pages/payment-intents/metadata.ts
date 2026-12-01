import { z } from 'zod';

export const metadataSchema = z.object({
  entries: z
    .array(z.object({ key: z.string().trim().min(1, 'Key is required'), value: z.string() }))
    .superRefine((entries, ctx) => {
      const seen = new Set<string>();
      entries.forEach((entry, index) => {
        const key = entry.key.trim();
        if (key && seen.has(key)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Duplicated key', path: [index, 'key'] });
        }
        seen.add(key);
      });
    }),
});

export type MetadataValues = z.infer<typeof metadataSchema>;

export const metadataToEntries = (metadata: Record<string, string>) =>
  Object.entries(metadata).map(([key, value]) => ({ key, value }));

export const entriesToMetadata = (entries: MetadataValues['entries']) =>
  Object.fromEntries(entries.map(({ key, value }) => [key.trim(), value]));
