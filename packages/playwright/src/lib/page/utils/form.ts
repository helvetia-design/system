import type { Page } from '@playwright/test'
import type { DsPage } from '../../types'

/**
 * Returns the `[name, value]` entries the browser would submit for the matched `<form>`.
 */
export const getFormEntries = (page: Page, selector = 'form') =>
  page.evaluate(sel => {
    const entries: [string, FormDataEntryValue][] = []
    new FormData(document.querySelector(sel) as HTMLFormElement).forEach((value, key) => entries.push([key, value]))
    return entries
  }, selector)

/**
 * Calls the native `reset()` of the matched `<form>`.
 */
export const resetForm = (page: Page, selector = 'form') =>
  page.evaluate(sel => (document.querySelector(sel) as HTMLFormElement).reset(), selector)

/**
 * Returns `checkValidity()` of the matched `<form>`.
 */
export const isFormValid = (page: Page, selector = 'form') =>
  page.evaluate(sel => (document.querySelector(sel) as HTMLFormElement).checkValidity(), selector)

/**
 * Mounts `html` inside a `<form>`, wrapped in a `<fieldset disabled>` or a plain `<div>`.
 */
export const mountInForm = (page: DsPage, html: string, { disabledFieldset = false } = {}) =>
  page.mount(`<form>${disabledFieldset ? `<fieldset disabled>${html}</fieldset>` : `<div>${html}</div>`}</form>`)
