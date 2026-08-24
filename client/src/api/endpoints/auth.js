import { http } from '../client.js'

export const inscription = (donnees) => http.post('/auth/register', donnees)

export const connexion = (donnees) => http.post('/auth/login', donnees)

export const deconnexion = () => http.post('/auth/logout')

export const moi = () => http.get('/auth/me')
