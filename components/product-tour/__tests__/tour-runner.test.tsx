import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

let capturedProps: Record<string, any> | null = null;
vi.mock('react-joyride', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-joyride')>()),
  Joyride: (props: Record<string, any>) => {
    capturedProps = props;
    return <div data-testid="joyride" data-run={String(props.run)} />;
  },
}));

const watch = vi.hoisted(() => ({
  targets: null as unknown,
  onMove: null as (() => void) | null,
  stop: vi.fn(),
}));
vi.mock('../tour-targets', () => ({
  watchTourTargetMoves: (targets: unknown, onMove: () => void) => {
    watch.targets = targets;
    watch.onMove = onMove;
    return watch.stop;
  },
}));

import { EVENTS, STATUS } from 'react-joyride';
import { TourRunner, TOUR_LOCALE, TOUR_OPTIONS } from '../tour-runner';
import { TourTooltip } from '../tour-tooltip';

const steps = [{ id: 'discover', target: '[data-tour="discover"]', content: 'Discover' }];

const stepData = { pageLabel: 'Discover', continues: false };
const base = { steps, stepData };

const event = (type: string, status: string) => ({ type, status, index: 0, step: steps[0] }) as any;

describe('TourRunner', () => {
  beforeEach(() => {
    capturedProps = null;
    watch.stop.mockReset();
  });

  it('configures joyride as a continuous, beacon-less tour with the custom tooltip', () => {
    render(<TourRunner {...base} run onEnd={vi.fn()} />);
    expect(screen.getByTestId('joyride')).toHaveAttribute('data-run', 'true');
    expect(capturedProps).toMatchObject({
      continuous: true,
      scrollToFirstStep: true,
      steps: [{ ...steps[0], data: stepData }],
      locale: TOUR_LOCALE,
      options: TOUR_OPTIONS,
    });
    expect(capturedProps?.tooltipComponent).toBe(TourTooltip);
    expect(TOUR_OPTIONS).toMatchObject({
      skipBeacon: true,
      blockTargetInteraction: true,
      closeButtonAction: 'skip',
      overlayClickAction: false,
      dismissKeyAction: false,
    });
  });

  it('says Next on the last button while the tour goes on to another page', () => {
    render(
      <TourRunner {...base} stepData={{ ...stepData, continues: true }} run onEnd={vi.fn()} />,
    );
    expect(capturedProps?.locale).toEqual({ ...TOUR_LOCALE, last: 'Next' });
    expect(capturedProps?.steps[0].data.continues).toBe(true);
  });

  it('re-measures the highlight when a target moves, until it unmounts', () => {
    const onResize = vi.fn();
    window.addEventListener('resize', onResize);
    const { unmount } = render(<TourRunner {...base} run onEnd={vi.fn()} />);

    expect(watch.targets).toEqual([steps[0].target]);
    watch.onMove?.();
    expect(onResize).toHaveBeenCalledTimes(1);

    unmount();
    expect(watch.stop).toHaveBeenCalledTimes(1);
    window.removeEventListener('resize', onResize);
  });

  it('passes run=false through', () => {
    render(<TourRunner {...base} run={false} onEnd={vi.fn()} />);
    expect(screen.getByTestId('joyride')).toHaveAttribute('data-run', 'false');
  });

  it('reports a finished tour', () => {
    const onEnd = vi.fn();
    render(<TourRunner {...base} run onEnd={onEnd} />);
    capturedProps?.onEvent(event(EVENTS.TOUR_END, STATUS.FINISHED));
    expect(onEnd).toHaveBeenCalledWith('finished');
  });

  it('reports a skipped tour (close button, ESC, or Skip)', () => {
    const onEnd = vi.fn();
    render(<TourRunner {...base} run onEnd={onEnd} />);
    capturedProps?.onEvent(event(EVENTS.TOUR_END, STATUS.SKIPPED));
    expect(onEnd).toHaveBeenCalledWith('skipped');
  });

  it('ignores every other event', () => {
    const onEnd = vi.fn();
    render(<TourRunner {...base} run onEnd={onEnd} />);
    capturedProps?.onEvent(event(EVENTS.STEP_AFTER, STATUS.RUNNING));
    capturedProps?.onEvent(event(EVENTS.TARGET_NOT_FOUND, STATUS.RUNNING));
    expect(onEnd).not.toHaveBeenCalled();
  });
});
