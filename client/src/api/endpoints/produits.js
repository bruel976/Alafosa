import { http } from '../client.js'

export const liste = (params) => http.get('/produits', params)

export const detail = (id) => http.get(`/produits/${id}`)

export const creer = (donnees) => http.post('/produits', donnees)

export const modifier = (id, donnees) => http.put(`/produits/${id}`, donnees)

export const supprimer = (id) => http.delete(`/produits/${id}`)
