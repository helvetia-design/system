/**
 * Public generated wrappers.
 *
 * Overlay wrappers with hand-authored replacements, and the renamed `ds-app`
 * root wrapper, stay public but are marked `@deprecated`. Prefer `Menu`, `Modal`,
 * `useToast`, `useSnackbar`, and `DsRoot`.
 */
export {
  DsAccordion,
  DsAccordionList,
  DsAppFooter,
  DsAppNavbar,
  DsBadge,
  DsBarChart,
  DsBrandButton,
  DsBrandIcon,
  DsButton,
  DsButtonGroup,
  DsCard,
  DsCardActions,
  DsCardContent,
  DsCardHeader,
  DsCardSubtitle,
  DsCardTitle,
  DsCarousel,
  DsCarouselItem,
  DsCheckbox,
  DsCheckboxGroup,
  DsChoiceGroup,
  DsChoiceItem,
  DsChoiceList,
  DsClose,
  DsContent,
  DsCounter,
  DsData,
  DsDataItem,
  DsDataLabel,
  DsDataValue,
  DsDatepicker,
  DsDivider,
  DsDrawer,
  DsFileUpload,
  DsHeading,
  DsHint,
  DsHintText,
  DsHintTitle,
  DsIcon,
  DsInput,
  DsPhoneInput,
  DsItem,
  DsLabel,
  DsLineChart,
  DsList,
  DsLogo,
  DsMenuItem,
  DsModalBody,
  DsModalHeader,
  DsNotification,
  DsNumberInput,
  DsPagination,
  DsPopup,
  DsProgressBar,
  DsRadio,
  DsRadioGroup,
  DsRoot,
  DsSegment,
  DsSegmentItem,
  DsSelect,
  DsSelectOptgroup,
  DsSelectOption,
  DsShape,
  DsSheet,
  DsSlider,
  DsSpinner,
  DsStack,
  DsStatusLabel,
  DsStep,
  DsStepPanel,
  DsSteps,
  DsTab,
  DsTabPanel,
  DsTabs,
  DsTag,
  DsTagGroup,
  DsText,
  DsTextarea,
  DsToggle,
  DsTooltip,
} from './generated/components.server'

/**
 * @deprecated Use `useToast` or `useSnackbar` instead. `DsAlertContainer` is the
 * internal overlay host those hooks already manage.
 */
export { DsAlertContainer } from './generated/components.server'

/**
 * @deprecated Use `Menu` instead. The generated wrapper does not keep React
 * `open` state in sync when the menu self-opens or self-dismisses.
 */
export { DsMenu } from './generated/components.server'

/**
 * @deprecated Use `Modal` instead. The generated wrapper does not keep React
 * `open` state in sync when the modal self-dismisses.
 */
export { DsModal } from './generated/components.server'

/**
 * @deprecated Use `useSnackbar` instead.
 */
export { DsSnackbar } from './generated/components.server'

/**
 * @deprecated Use `useToast` instead.
 */
export { DsToast } from './generated/components.server'
