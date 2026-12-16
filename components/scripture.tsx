import { getPassage } from '@/lib/bible';
import { ScriptureCard } from './scripture-card';

interface ScriptureProps {
  reference: string;
  note?: string;
}

export function Scripture({ reference, note }: ScriptureProps) {
  const passages = getPassage(reference);

  return (
    <ScriptureCard reference={reference} passages={passages} note={note} />
  );
}