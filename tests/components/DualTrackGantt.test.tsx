import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DualTrackGantt from '@/components/gantt/DualTrackGantt';
import { createEmptyProject } from '@/domain/project.factory';

const project = createEmptyProject({ title: 'T', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12 });

describe('DualTrackGantt', () => {
  it('renders 6 step labels', () => {
    render(
      <MemoryRouter>
        <DualTrackGantt project={project} onNavigateStep={() => {}} />
      </MemoryRouter>,
    );
    expect(screen.getByText('选题')).toBeInTheDocument();
    expect(screen.getByText('文献调研')).toBeInTheDocument();
    expect(screen.getByText('搭骨架')).toBeInTheDocument();
    expect(screen.getByText('写初稿')).toBeInTheDocument();
    expect(screen.getByText('审稿')).toBeInTheDocument();
    expect(screen.getByText('润色定稿')).toBeInTheDocument();
  });

  it('clicking a track bar calls onNavigateStep with that stepId', () => {
    const onNav = vi.fn();
    render(
      <MemoryRouter>
        <DualTrackGantt project={project} onNavigateStep={onNav} />
      </MemoryRouter>,
    );
    const allBars = screen.getAllByRole('button');
    fireEvent.click(allBars[0]); // first bar = topic.aiTrack
    expect(onNav).toHaveBeenCalledWith('topic');
  });

  it('renders today marker line', () => {
    render(
      <MemoryRouter>
        <DualTrackGantt project={project} onNavigateStep={() => {}} />
      </MemoryRouter>,
    );
    expect(screen.getByText('今天')).toBeInTheDocument();
  });
});
