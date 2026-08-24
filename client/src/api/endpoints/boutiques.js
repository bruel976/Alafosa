import { http } from '../client.js'

export const detail = (id, params) => http.get(`/boutiques/${id}`, params)

export const modifierMienne = (donnees) => http.put('/boutiques/moi', donnees)

export const statistiques = () => http.get('/boutiques/moi/statistiques')
