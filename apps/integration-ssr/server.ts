import { createHash, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import compression from 'compression'
import express from 'express'
import { renderToString } from '@helvetia-design/core/hydrate'
import { ssrRenderOptions } from '@helvetia-design/core/ssr'

// Server-rendered fragment: real markup for every ds-* custom element, already inside a
// declarative shadow root, before any client-side JavaScript runs.
const fragment = `
  <ds-root>
    <main class="ds-container mt-base">
      <h1 class="ds-heading" data-testid="heading">Hello World</h1>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
         <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-button data-testid="button">Button</ds-button>
      <ds-input data-testid="input" name="ssr-input" label="Name"></ds-input>
      <ds-checkbox data-testid="checkbox">Accept</ds-checkbox>
      <ds-button id="tooltip-trigger">Hover me</ds-button>
      <ds-tooltip data-testid="tooltip" reference="tooltip-trigger">Hint</ds-tooltip>
    </main>
  </ds-root>
`

async function renderPage(): Promise<string> {
  const { html } = await renderToString(fragment, {
    fullDocument: false,
    prettyHtml: true,
    serializeShadowRoot: 'declarative-shadow-dom',
  })

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>42</title>
    <meta name="description" content="SSR integration harness for the Helvetia Design System." />
    <link rel="stylesheet" href="/assets/base.tokens.css" />
    <link rel="stylesheet" href="/assets/design-system.min.css" />
  </head>
  <body>
    ${html}
    <script type="module" src="/assets/design-system/design-system.esm.js"></script>
  </body>
</html>
`
}

// ─── SSR vs CSR demo ──────────────────────────────────────────────────────────
// Same markup per page; `ssr` runs it through renderToString, `csr` ships it raw
// and lets the lazy loader render every ds-* in the browser.

// Inline in <head> so observers start before anything paints.
const metricsScript = `<script>
(() => {
  const m = { fcp: '…', lcp: '…', cls: 0, hydrated: '…' }
  const ms = v => Math.round(v) + ' ms'
  const draw = () => {
    const el = document.getElementById('demo-metrics')
    if (el) el.textContent = 'FCP ' + m.fcp + ' · LCP ' + m.lcp + ' · CLS ' + m.cls.toFixed(3) + ' · all ds-* ready ' + m.hydrated
  }
  new PerformanceObserver(l => l.getEntries().forEach(e => { if (e.name === 'first-contentful-paint') { m.fcp = ms(e.startTime); draw() } })).observe({ type: 'paint', buffered: true })
  new PerformanceObserver(l => { const e = l.getEntries().at(-1); m.lcp = ms(e.startTime); draw() }).observe({ type: 'largest-contentful-paint', buffered: true })
  new PerformanceObserver(l => { l.getEntries().forEach(e => { if (!e.hadRecentInput) m.cls += e.value }); draw() }).observe({ type: 'layout-shift', buffered: true })
  addEventListener('DOMContentLoaded', async () => {
    draw()
    const els = [...document.querySelectorAll('*')].filter(el => el.localName.startsWith('ds-'))
    await Promise.all([...new Set(els.map(el => el.localName))].map(t => customElements.whenDefined(t)))
    await Promise.all(els.map(el => el.componentOnReady?.()))
    m.hydrated = ms(performance.now()) + ' (' + els.length + ' els)'
    draw()
  })
})()
</script>`

const metricsBadge = `<div id="demo-metrics" role="status" style="position:fixed;bottom:0;left:0;right:0;z-index:9999;padding:8px 16px;font:14px/1.4 monospace;background:#000;color:#fff"></div>`

function head(title: string, extra = ''): string {
  return `<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    ${extra}
    <link rel="stylesheet" href="/assets/base.tokens.css" />
    <link rel="stylesheet" href="/assets/design-system.min.css" />
  </head>`
}

function shell(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
  ${head(title, metricsScript)}
  <body>
    ${body}
    ${metricsBadge}
    <script type="module" src="/assets/design-system/design-system.esm.js"></script>
  </body>
</html>
`
}

const demoIndex = `<!doctype html>
<html lang="en">
  ${head('SSR vs CSR demo')}
  <body>
    <main class="ds-container">
      <h1 class="ds-heading">SSR vs CSR demo</h1>
      <p class="ds-text">Same page, rendered on the server (SSR) or in the browser (CSR). Compare the badge at the bottom of each page.</p>
      <p class="ds-text">Best seen with DevTools → Performance → CPU 4× slowdown + Network "Slow 4G", cache disabled. Add <code>?repeat=10</code> for a bigger page.</p>
      <table class="ds-table">
        <thead><tr><th>Authoring</th><th>SSR (shadow DOM)</th><th>SSR (scoped)</th><th>CSR</th></tr></thead>
        <tbody>
          <tr><td>Web components (&lt;ds-button&gt;)</td><td><a class="ds-link" href="/demo/wc/ssr">/demo/wc/ssr</a></td><td><a class="ds-link" href="/demo/wc/scoped">/demo/wc/scoped</a></td><td><a class="ds-link" href="/demo/wc/csr">/demo/wc/csr</a></td></tr>
          <tr><td>CSS classes (.ds-button)</td><td><a class="ds-link" href="/demo/css/ssr">/demo/css/ssr</a></td><td><a class="ds-link" href="/demo/css/scoped">/demo/css/scoped</a></td><td><a class="ds-link" href="/demo/css/csr">/demo/css/csr</a></td></tr>
        </tbody>
      </table>
      <p class="ds-text">Known: ds-tabs SSR markup differs slightly from the browser render (#326), so it can shift on hydration.</p>
    </main>
  </body>
</html>
`

const DEMO_STYLES = ['wc', 'css'] as const
// scoped = SSR mostly without shadow roots: component CSS emitted once in <head>; complex families stay shadow DOM (@helvetia-design/core/ssr)
const DEMO_MODES = ['ssr', 'scoped', 'csr'] as const
type DemoStyle = (typeof DEMO_STYLES)[number]
type DemoMode = (typeof DEMO_MODES)[number]
const isDemoStyle = (v: string): v is DemoStyle => (DEMO_STYLES as readonly string[]).includes(v)
const isDemoMode = (v: string): v is DemoMode => (DEMO_MODES as readonly string[]).includes(v)

// literal URLs so Vercel's file tracing bundles both pages into the function
const DEMO_PAGES: Record<DemoStyle, URL> = {
  wc: new URL('./pages/wc.html', import.meta.url),
  css: new URL('./pages/css.html', import.meta.url),
}

async function renderDemo(style: DemoStyle, mode: DemoMode, repeat: number): Promise<string> {
  const page = await readFile(DEMO_PAGES[style], 'utf8')
  const fragment = page.replace(/<!--repeat-start-->([\s\S]*)<!--repeat-end-->/, (_, main: string) =>
    main.repeat(repeat),
  )
  const title = `${style.toUpperCase()} · ${mode.toUpperCase()}`
  if (mode === 'csr') return shell(title, fragment)
  if (mode === 'scoped') {
    // full document: scoped mode puts the component CSS into <head>, which a fragment render drops
    return (await renderToString(shell(title, fragment), ssrRenderOptions)).html ?? ''
  }
  const { html } = await renderToString(fragment, {
    fullDocument: false,
    // Stencil stops after 300 components by default; ?repeat=50 needs thousands
    maxHydrateCount: ssrRenderOptions.maxHydrateCount,
    serializeShadowRoot: 'declarative-shadow-dom',
  })
  return shell(title, html ?? '')
}

const app = express()

// Vercel compresses responses itself (brotli, ADR 0045); gzip here would block that
if (!process.env.VERCEL) app.use(compression())

// Optional HTTP Basic Auth for the hosted demo: any user name, password from DEMO_PASSWORD.
// Static files on Vercel (public/) are served by the CDN and stay open; they are the public npm bundles.
const demoPassword = process.env.DEMO_PASSWORD
if (demoPassword) {
  const digest = (v: string) => createHash('sha256').update(v).digest()
  const expected = digest(demoPassword)
  app.use((req, res, next) => {
    const [scheme, encoded = ''] = (req.headers.authorization ?? '').split(' ')
    const password = Buffer.from(encoded, 'base64').toString().split(':').slice(1).join(':')
    if (scheme === 'Basic' && timingSafeEqual(digest(password), expected)) return next()
    res.set('WWW-Authenticate', 'Basic realm="Helvetia SSR demo"').status(401).send('Password required')
  })
}

app.get('/', async (_req, res) => {
  res.type('html').send(await renderPage())
})

app.get('/demo', (_req, res) => {
  res.type('html').send(demoIndex)
})

app.get('/demo/:style/:mode', async (req, res) => {
  const { style, mode } = req.params
  if (!isDemoStyle(style) || !isDemoMode(mode)) {
    res.sendStatus(404)
    return
  }
  // capped so a typo can't make the server render forever
  // explicit bound check (not Math.min) so CodeQL sees the guard (js/resource-exhaustion)
  const n = Number(req.query.repeat)
  const repeat = n > 50 ? 50 : n >= 1 ? Math.floor(n) : 1
  res.type('html').send(await renderDemo(style, mode, repeat))
})

// `pnpm copy-assets` stages everything the client needs — the design-system JS
// chunks plus the tokens/styles CSS — into public/assets, served as-is below (on Vercel the
// CDN serves public/ at the same paths). These
// filenames aren't content-hashed, so a year-long immutable cache means a
// client who visited before a design-system upgrade won't see new bytes
// until the cache expires or they hard-refresh. Acceptable for this demo
// harness; a real deployment would fingerprint these filenames instead.
// resolved from this file, not the cwd, so it also works inside the Vercel function bundle
app.use(express.static(fileURLToPath(new URL('./public', import.meta.url)), { maxAge: '1y', immutable: true }))

// Vercel runs the exported app as a function; locally it listens
export default app

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT ?? 3100)
  app.listen(port, () => {
    console.log(`integration-ssr listening on http://localhost:${port}`)
  })
}
