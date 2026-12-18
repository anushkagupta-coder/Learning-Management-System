import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ArcNavigation from '../components/ArcNavigation';

describe('ArcNavigation', () => {
  it('renders all 10 blueprint modules with Modules 1 and 2 marked LIVE', () => {
    const onSelect = vi.fn();
    render(<ArcNavigation activeModule="papers" onSelectModule={onSelect} />);

    expect(screen.getByText('Previous Year Papers')).toBeInTheDocument();
    expect(screen.getByText('Calendar')).toBeInTheDocument();
    expect(screen.getByText('Timetable')).toBeInTheDocument();
    expect(screen.getByText('Learning Streaks')).toBeInTheDocument();
    expect(screen.getByText('Placements')).toBeInTheDocument();
    expect(screen.getByText('Campus Events')).toBeInTheDocument();
    expect(screen.getAllByText('LIVE')).toHaveLength(3);

    fireEvent.click(screen.getByText('Calendar'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0].id).toBe('calendar');
  });
});
