import { HugeiconsIcon } from '@hugeicons/react';
import {
  CheckListIcon,
  Note04Icon,
  BlockGameIcon,
  PuzzleIcon,
} from '@hugeicons/core-free-icons';
import type { TutorialStepId } from '@/lib/home';

const TUTORIAL_ICONS = {
  'starting-out': BlockGameIcon,
  onboarding: PuzzleIcon,
  assessment: CheckListIcon,
  diary: Note04Icon,
} as const;

export function TutorialAid({ id }: { id: TutorialStepId }) {
  return <HugeiconsIcon icon={TUTORIAL_ICONS[id]} size={48} strokeWidth={1.5} aria-hidden />;
}
