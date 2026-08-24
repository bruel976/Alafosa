export class ApiError extends Error {
  constructor(statut, charge = {}) {
    super(charge.message || 'Une erreur est survenue.')
    this.name = 'ApiError'
    this.statut = statut
    this.code = charge.code ?? null
    this.errors = charge.errors ?? null
    this.contexte = charge.contexte ?? null
  }

  get estValidation() {
    return this.statut === 422 && !!this.errors
  }

  get estAuthentification() {
    return this.statut === 401
  }

  get estAutorisation() {
    return this.statut === 403
  }

  messagePour(champ) {
    return this.errors?.[champ]?.[0] ?? null
  }
}

export class EndpointAbsentError extends Error {
  constructor(description) {
    super(description)
    this.name = 'EndpointAbsentError'
  }
}

export class ReseauError extends Error {
  constructor(cause) {
    super("L'API est injoignable. Vérifiez que le serveur Laravel est démarré.")
    this.name = 'ReseauError'
    this.cause = cause
  }
}
