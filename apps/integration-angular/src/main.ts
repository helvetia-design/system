import { bootstrapApplication } from '@angular/platform-browser'

import { trackDsEvents } from '@helvetia-design/analytics'
import { adobeDataLayer } from '@helvetia-design/analytics/adobe'

import { App } from './app/app'
import { appConfig } from './app/app.config'

trackDsEvents({ adapters: [adobeDataLayer()] })

bootstrapApplication(App, appConfig).catch(err => console.error(err))
