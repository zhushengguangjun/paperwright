import type { ComponentType } from 'react';
import type { StepId } from '@/types/project';
import QuestionTreeOrganizer from './QuestionTreeOrganizer';
import RefsTableOrganizer from './RefsTableOrganizer';
import OutlineTreeOrganizer from './OutlineTreeOrganizer';
import ParagraphWallOrganizer from './ParagraphWallOrganizer';
import IssueListOrganizer from './IssueListOrganizer';
import ChecklistOrganizer from './ChecklistOrganizer';

export interface OrganizerProps {
  data: any;
  onChange: (next: any) => void;
}

export const ORGANIZER_REGISTRY: Record<StepId, ComponentType<OrganizerProps>> = {
  topic: QuestionTreeOrganizer,
  literature: RefsTableOrganizer,
  skeleton: OutlineTreeOrganizer,
  draft: ParagraphWallOrganizer,
  review: IssueListOrganizer,
  final: ChecklistOrganizer,
};
