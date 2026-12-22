'use client';

import { useCallback, useEffect, useMemo } from 'react';
import {
  EVENTS,
  Joyride,
  STATUS,
  type EventData,
  type Locale,
  type Options,
  type Step,
} from 'react-joyride';

import { watchTourTargetMoves } from './tour-targets';
import { TourTooltip, type TourStepData } from './tour-tooltip';
import type { TourOutcome } from './use-tour-completion';

/** Button names (also the buttons' accessible names). */
export const TOUR_LOCALE: Locale = {
  back: 'Back',
  close: 'Close tour',
  last: 'Done',
  next: 'Next',
  skip: 'Skip tour',
};

export const TOUR_OPTIONS: Partial<Options> = {
  // Tooltips open directly; no beacons to click first.
  skipBeacon: true,
  // Most targets are always in view; steps that may sit below the fold opt back in.
  skipScroll: true,
  // The spotlight shows the element; opening it mid-tour would fight the overlay.
  blockTargetInteraction: true,
  // The close button and ESC (handled in TourTooltip) leave the tour; an
  // overlay click does nothing, so a stray click can't lose the user's place.
  closeButtonAction: 'skip',
  overlayClickAction: false,
  dismissKeyAction: false,
  overlayColor: 'rgba(17, 24, 39, 0.55)',
  spotlightPadding: 6,
  spotlightRadius: 8,
  // The shell can still be settling when the tour starts.
  targetWaitTimeout: 3000,
  // Above the sidebar (z-10), navbar (z-40), dialogs and the mentor widget (z-50).
  zIndex: 1000,
  arrowColor: '#ffffff',
  backgroundColor: '#ffffff',
};

export type TourRunnerProps = {
  steps: Step[];
  run: boolean;
  stepData: TourStepData;
  onEnd: (outcome: TourOutcome) => void;
};

/** Thin react-joyride host; loaded on demand so the library stays out of the shared chunk. */
export function TourRunner({ steps, run, stepData, onEnd }: TourRunnerProps) {
  const { pageLabel, continues } = stepData;
  const stepsWithData = useMemo(
    () => steps.map((step) => ({ ...step, data: { ...step.data, pageLabel, continues } })),
    [steps, pageLabel, continues],
  );
  const locale = useMemo(
    () => (continues ? { ...TOUR_LOCALE, last: TOUR_LOCALE.next } : TOUR_LOCALE),
    [continues],
  );

  useEffect(() => {
    if (!run) return;
    // A window resize is the only outside trigger that makes Joyride
    // re-measure the spotlight; it is sent only when a target really moved.
    return watchTourTargetMoves(
      steps.map((step) => step.target),
      () => window.dispatchEvent(new Event('resize')),
    );
  }, [run, steps]);

  const handleEvent = useCallback(
    (data: EventData) => {
      if (data.type !== EVENTS.TOUR_END) return;
      onEnd(data.status === STATUS.FINISHED ? 'finished' : 'skipped');
    },
    [onEnd],
  );

  return (
    <Joyride
      run={run}
      steps={stepsWithData}
      continuous
      scrollToFirstStep
      tooltipComponent={TourTooltip}
      locale={locale}
      options={TOUR_OPTIONS}
      onEvent={handleEvent}
    />
  );
}

export default TourRunner;
