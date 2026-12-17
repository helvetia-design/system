import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import starlightLlmsTxt from 'starlight-llms-txt'

export default defineConfig({
  site: process.env.DOCS_SITE ?? 'http://localhost:4321',
  integrations: [
    starlight({
      title: 'Helvetia Design System',
      plugins: [starlightLlmsTxt()],
      customCss: ['./src/styles/custom.css'],
      sidebar: [
        { label: 'Welcome', link: '/' },
        { label: 'Components', items: [{ autogenerate: { directory: 'components' } }] },
      ],
    }),
  ],
})
