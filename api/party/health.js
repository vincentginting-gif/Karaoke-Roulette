import { partyEnabled, send } from './_http.js'

export default function handler(_req, res) {
  send(res, 200, { ok: true, enabled: partyEnabled() })
}
