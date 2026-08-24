import { http } from '../client.js'

export const liste = (params) => http.get('/categories', params)

export const creer = (donnees) => http.post('/categories', donnees)

export const modifier = (id, donnees) => http.put(`/categories/${id}`, donnees)

export const supprimer = (id) => http.delete(`/categories/${id}`)
