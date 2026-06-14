import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { OrganizerPanel } from '@/components/step-detail/OrganizerPanel';

describe('OrganizerPanel (config-driven)', () => {
  it('renders QuestionTreeOrganizer for topic step', () => {
    render(<OrganizerPanel stepId="topic" data={{}} onChange={() => {}} />);
    expect(screen.getByTestId('organizer-question-tree')).toBeInTheDocument();
  });

  it('renders RefsTableOrganizer for literature step', () => {
    render(<OrganizerPanel stepId="literature" data={{}} onChange={() => {}} />);
    expect(screen.getByTestId('organizer-refs-table')).toBeInTheDocument();
  });

  it('renders OutlineTreeOrganizer for skeleton step', () => {
    render(<OrganizerPanel stepId="skeleton" data={{}} onChange={() => {}} />);
    expect(screen.getByTestId('organizer-outline-tree')).toBeInTheDocument();
  });

  it('renders ParagraphWallOrganizer for draft step', () => {
    render(<OrganizerPanel stepId="draft" data={{}} onChange={() => {}} />);
    expect(screen.getByTestId('organizer-paragraph-wall')).toBeInTheDocument();
  });

  it('renders IssueListOrganizer for review step', () => {
    render(<OrganizerPanel stepId="review" data={{}} onChange={() => {}} />);
    expect(screen.getByTestId('organizer-issue-list')).toBeInTheDocument();
  });

  it('renders ChecklistOrganizer for final step', () => {
    render(<OrganizerPanel stepId="final" data={{}} onChange={() => {}} />);
    expect(screen.getByTestId('organizer-checklist')).toBeInTheDocument();
  });
});
