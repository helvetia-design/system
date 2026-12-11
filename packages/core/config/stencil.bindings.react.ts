import { reactOutputTarget } from '@stencil/react-output-target'

export const ReactGenerator = (): any =>
  reactOutputTarget({
    outDir: '../react/src/generated',
    customElementsDir: 'components',
    // Stencil's hydrate module without the 300-component limit (the output target can't pass maxHydrateCount).
    hydrateModule: '@helvetia-design/core/ssr-hydrate',
    /**
     * Required by `@stencil/react-output-target` whenever `hydrateModule` is set.
     * The generated `components.server.ts` namespace-imports the sibling client wrappers.
     */
    clientModule: './components.js',
    serializeShadowRoot: 'declarative-shadow-dom',
  })
