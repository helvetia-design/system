import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { docsLoader } from '@astrojs/starlight/loaders'
import { docsSchema } from '@astrojs/starlight/schema'

const COMPONENTS_JSON = resolve(process.cwd(), '../../packages/core/docs/components.json')

const named = z.object({ name: z.string(), docs: z.string().default('') })

/** One entry per component, read from the Stencil docs-json output. Nothing is copied by hand. */
const apiDocs = defineCollection({
  loader: {
    name: 'components-json',
    load: async ({ store, parseData }) => {
      if (!existsSync(COMPONENTS_JSON)) {
        throw new Error(`Missing ${COMPONENTS_JSON}. Build core first: pnpm --filter @helvetia-design/core build`)
      }
      const { components } = JSON.parse(readFileSync(COMPONENTS_JSON, 'utf8'))
      store.clear()
      for (const component of components) {
        const data = await parseData({ id: component.tag, data: component })
        store.set({ id: component.tag, data })
      }
    },
  },
  schema: z.object({
    tag: z.string(),
    props: z.array(
      z.object({
        name: z.string(),
        attr: z.string().optional(),
        type: z.string(),
        default: z.string().optional(),
        required: z.boolean().default(false),
        docs: z.string().default(''),
      }),
    ),
    slots: z.array(named),
    parts: z.array(named),
    styles: z.array(named),
    events: z.array(z.object({ event: z.string(), docs: z.string().default('') })),
  }),
})

/** Component prose, one JSON file per component. */
const componentDocs = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/component-docs' }),
  schema: z.object({
    tag: z.string(),
    overview: z.string(),
    usage: z.string(),
    accessibility: z.string(),
  }),
})

const link = z.object({ title: z.string(), text: z.string(), href: z.string() })

const welcome = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/welcome' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    intro: z.string(),
    tiles: z.array(link.extend({ color: z.enum(['green', 'red', 'yellow', 'purple']) })),
    actions: z.array(z.object({ label: z.string(), href: z.string(), primary: z.boolean() })),
    advantages: z.object({
      title: z.string(),
      intro: z.string(),
      items: z.array(z.object({ icon: z.string(), title: z.string(), text: z.string() })),
    }),
    guides: z.object({ title: z.string(), intro: z.string(), items: z.array(link) }),
    frameworks: z.object({
      title: z.string(),
      intro: z.string(),
      items: z.array(z.object({ icon: z.enum(['react', 'angular', 'html']), name: z.string(), text: z.string() })),
    }),
  }),
})

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
  apiDocs,
  componentDocs,
  welcome,
}
