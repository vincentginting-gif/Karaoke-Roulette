import { addPlayer, removePlayer } from './_core.js'
import { endpoint } from './_http.js'

export default endpoint('POST', async ({ body, store }) => ({
  state: body.action === 'remove' ? await removePlayer(store, body) : await addPlayer(store, body),
}))
