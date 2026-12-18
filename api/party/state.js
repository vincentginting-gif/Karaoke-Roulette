import { getState } from './_core.js'
import { endpoint } from './_http.js'

// Polling: Geräte-ID im Header (nicht in der URL), `have` = bekannte Songanzahl.
export default endpoint('GET', async ({ query, req, store }) => ({
  state: await getState(store, query.code, req.headers['x-device-id'], query.have),
}))
