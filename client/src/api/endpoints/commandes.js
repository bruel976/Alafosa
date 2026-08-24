import { http } from '../client.js'

export const estimation = (donnees) => http.post('/commandes/estimation', donnees)

export const creer = (donnees) => http.post('/commandes', donnees)

export const liste = (params) => http.get('/commandes', params)

export const detail = (id) => http.get(`/commandes/${id}`)

export const changerStatut = (id, statut) => http.patch(`/commandes/${id}/statut`, { statut })

export const listeVendeur = (params) => http.get('/boutiques/moi/commandes', params)

export const detailVendeur = (id) => http.get(`/boutiques/moi/commandes/${id}`)
