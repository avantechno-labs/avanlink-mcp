export const SERVER_NAME = 'avanlink'

export const BASE_URL = process.env.AVANLINK_BASE_URL || 'https://www.link.avanlabs.com'

/** JSON-RPC endpoint the stdio bridge forwards to. Authenticates via the x-api-key header. */
export const RPC_URL = `${BASE_URL}/api/mcp`

/** SSE endpoint. Accepts ?apiKey= in the query string, for clients that take a bare URL. */
export const SSE_URL = `${BASE_URL}/api/mcp/sse`

export const KEYS_PAGE_URL = `${BASE_URL}/dashboard/mcp`

export const API_KEY_ENV = 'AVANLINK_API_KEY'
