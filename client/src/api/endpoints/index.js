import * as auth from './auth.js'
import * as produits from './produits.js'
import * as categories from './categories.js'
import * as commandes from './commandes.js'
import * as boutiques from './boutiques.js'
import * as admin from './admin.js'

export const adaptateurHttp = { auth, produits, categories, commandes, boutiques, admin }
