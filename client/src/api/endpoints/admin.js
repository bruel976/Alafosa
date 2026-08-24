import { http } from '../client.js'

export const utilisateurs = (params) => http.get('/admin/utilisateurs', params)

export const modifierUtilisateur = (id, donnees) => http.patch(`/admin/utilisateurs/${id}`, donnees)

export const parametres = () => http.get('/admin/parametres')

export const modifierParametres = (parametresModifies) =>
  http.put('/admin/parametres', { parametres: parametresModifies })
