import { updateSettings } from './_core.js'
import { endpoint } from './_http.js'

export default endpoint('POST', async ({ body, store }) => ({ state: await updateSettings(store, body) }))
