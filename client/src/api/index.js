import { adaptateurHttp } from './endpoints/index.js'
import { adaptateurDemo } from './mock/index.js'

export const MODE_DEMO = String(import.meta.env.VITE_API_MOCK ?? 'true') !== 'false'

export const api = MODE_DEMO ? adaptateurDemo : adaptateurHttp

export { ApiError, EndpointAbsentError, ReseauError } from './erreurs.js'
