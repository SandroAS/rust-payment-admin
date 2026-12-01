import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import { Button } from '@/components/ui';
import { entriesToMetadata, metadataSchema, metadataToEntries } from './metadata';
import type { MetadataValues } from './metadata';

interface MetadataEditorProps {
  metadata: Record<string, string>;
  saving: boolean;
  onSave: (metadata: Record<string, string>) => void;
}

/** Key/value editor for the intent's free-form string map. */
export function MetadataEditor({ metadata, saving, onSave }: MetadataEditorProps) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<MetadataValues>({
    resolver: zodResolver(metadataSchema),
    defaultValues: { entries: metadataToEntries(metadata) },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'entries' });

  return (
    <form onSubmit={handleSubmit(({ entries }) => onSave(entriesToMetadata(entries)))} className="flex flex-col gap-3">
      {fields.length === 0 && <p className="text-sm text-slate-500">No metadata.</p>}
      {fields.map((field, index) => {
        const keyError = errors.entries?.[index]?.key?.message;
        return (
          <div key={field.id} className="flex flex-col gap-1">
            <div className="flex gap-2">
              <input
                className="input"
                placeholder="key"
                aria-label={`Metadata key ${index + 1}`}
                aria-invalid={keyError ? true : undefined}
                {...register(`entries.${index}.key`)}
              />
              <input
                className="input"
                placeholder="value"
                aria-label={`Metadata value ${index + 1}`}
                {...register(`entries.${index}.value`)}
              />
              <Button variant="ghost" aria-label={`Remove metadata ${index + 1}`} onClick={() => remove(index)}>
                ✕
              </Button>
            </div>
            {keyError && <p className="text-xs text-rose-600">{keyError}</p>}
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => append({ key: '', value: '' })}>
          Add field
        </Button>
        <Button type="submit" loading={saving} disabled={!isDirty}>
          Save metadata
        </Button>
      </div>
    </form>
  );
}
