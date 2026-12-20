import type { DsTrackingAction } from './types'

/**
 * Allowlist of ds* events the library listens to. Everything else (dsFocus, dsBlur, dsInput,
 * dsKeyPress, dsWill*, dsDidLoad, field dsClick …) is out on purpose. A spec checks every name
 * still exists in core.
 */
export const DEFAULT_EVENT_MAP: Readonly<Record<string, DsTrackingAction>> = {
  dsClick: 'click',
  dsActionClick: 'click',
  dsCloseClick: 'click',
  dsChange: 'change',
  dsDidPresent: 'open',
  dsOpened: 'open',
  dsMenuOpenEnd: 'open',
  dsDidDismiss: 'close',
  dsClosed: 'close',
  dsMenuCloseEnd: 'close',
  dsToggle: 'toggle',
  dsTabSelect: 'select',
  dsStepSelect: 'select',
  dsSelect: 'select',
  dsNavigate: 'navigate',
  dsFilesAdded: 'upload',
  dsFilesRemoved: 'upload',
  dsRejectedFile: 'upload',
}

/** Components whose `dsClick` fires on every click into the field: not tracked by default. */
export const FIELD_COMPONENTS: ReadonlySet<string> = new Set([
  'ds-input',
  'ds-select',
  'ds-textarea',
  'ds-datepicker',
  'ds-slider',
  'ds-number-input',
])
