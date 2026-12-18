import { getState, rateLimit } from './_core.js'
import { clientIp, endpoint } from './_http.js'

export default endpoint('POST', async ({ body, req, store }) => {
  // Bremst das Durchprobieren von Raum-Codes.
  await rateLimit(store, 'join', clientIp(req), 30, 60)
  return { state: await getState(store, body.code, body.deviceId) }
})
