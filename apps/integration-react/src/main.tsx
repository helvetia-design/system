import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { trackDsEvents } from '@helvetia-design/analytics'
import { adobeDataLayer } from '@helvetia-design/analytics/adobe'

import { Root } from './Root'

import '@helvetia-design/tokens/css/base'
import '@helvetia-design/styles/css/design-system'

trackDsEvents({ adapters: [adobeDataLayer()] })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
