import { createRoom, rateLimit } from './_core.js'
import { clientIp, endpoint } from './_http.js'

export default endpoint('POST', async ({ body, req, store }) => {
  await rateLimit(store, 'create', clientIp(req), 10, 60)
  return createRoom(store, body)
})
