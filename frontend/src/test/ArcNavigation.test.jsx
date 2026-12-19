import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ArcNavigation from '../components/ArcNavigation';

describe('ArcNavigation', () => {
  it('renders all 10 blueprint modules with Modules 1 to 8 marked LIVE', () => {
    const onSelect = vi.fn();
    render(<ArcNavigation activeModule="papers" onSelectModule={onSelect} />);

    expect(screen.getByText('Previous Year Papers')).toBeInTheDocument();
    expect(screen.getByText('Calendar')).toBeInTheDocument();
    expect(screen.getByText('Timetable')).toBeInTheDocument();
    expect(screen.getByText('Learning Streaks')).toBeInTheDocument();
    expect(screen.getByText('Placements')).toBeInTheDocument();
    expect(screen.getByText('Community')).toBeInTheDocument();
    expect(screen.getByText('Notes Library')).toBeInTheDocument();
    expect(screen.getByText('News & Updates')).toBeInTheDocument();
    expect(screen.getByText('Mock Tests')).toBeInTheDocument();
    expect(screen.getByText('Campus Events')).toBeInTheDocument();
    expect(screen.getAllByText('LIVE')).toHaveLength(9);

    fireEvent.click(screen.getByText('Calendar'));
    fireEvent.click(screen.getByText('Learning Streaks'));
    fireEvent.click(screen.getByText('Placements'));
    fireEvent.click(screen.getByText('Community'));
    fireEvent.click(screen.getByText('Notes Library'));
    fireEvent.click(screen.getByText('News & Updates'));
    fireEvent.click(screen.getByText('Mock Tests'));
    expect(onSelect).toHaveBeenCalledTimes(7);
    expect(onSelect.mock.calls[0][0].id).toBe('calendar');
    expect(onSelect.mock.calls[1][0].id).toBe('streaks');
    expect(onSelect.mock.calls[2][0].id).toBe('placements');
    expect(onSelect.mock.calls[3][0].id).toBe('community');
    expect(onSelect.mock.calls[4][0].id).toBe('notes');
    expect(onSelect.mock.calls[5][0].id).toBe('news');
    expect(onSelect.mock.calls[6][0].id).toBe('tests');
  });
});
