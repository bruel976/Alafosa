import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Bouton from '../components/ui/Bouton.jsx'
import { BadgeActif } from '../components/ui/Badge.jsx'
import MenuActions from '../components/ui/MenuActions.jsx'
import Modale, { ModaleConfirmation } from '../components/ui/Modale.jsx'
import Pagination from '../components/ui/Pagination.jsx'
import { ChampSelection, ChampTexte } from '../components/ui/Champ.jsx'
import { BandeauErreur, EtatErreur, EtatVide, Squelette } from '../components/ui/Etats.jsx'
import { api } from '../api/index.js'
import { useMutation, useRequete } from '../hooks/useRequete.js'
import { useDebounce } from '../hooks/useDebounce.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToasts } from '../context/ToastContext.jsx'
import { formatDate, formatNombre, initiales, nomComplet } from '../lib/format.js'
import { ROLES } from '../lib/statuts.js'

const ONGLETS = [
  { cle: 'vendeur', libelle: 'Vendeurs' },
  { cle: 'client', libelle: 'Clients' },
  { cle: '', libelle: 'Tous' },
]

const FORMULAIRE_VIDE = {
  prenom: '',
  nom: '',
  email: '',
  mot_de_passe: '',
  mot_de_passe_confirmation: '',
  role: 'client',
  nom_boutique: '',
}

function ModaleNouvelUtilisateur({ ouverte, onFermer, onCree }) {
  const { succes } = useToasts()
  const [formulaire, setFormulaire] = useState(FORMULAIRE_VIDE)
  const mutation = useMutation(api.auth.inscription)

  useEffect(() => {
    if (ouverte) {
      setFormulaire(FORMULAIRE_VIDE)
      mutation.setErreur(null)
    }
  }, [ouverte])

  const champ = (nom) => ({
    value: formulaire[nom],
    onChange: (evenement) => setFormulaire((etat) => ({ ...etat, [nom]: evenement.target.value })),
    erreur: mutation.erreur?.messagePour?.(nom),
  })

  const soumettre = async (evenement) => {
    evenement.preventDefault()
    const charge = { ...formulaire }
    if (charge.role !== 'vendeur') delete charge.nom_boutique
    const reponse = await mutation.executer(charge)
    if (!reponse) return
    succes(`Compte ${reponse.utilisateur.email} créé.`)
    onCree?.()
    onFermer()
  }

  return (
    <Modale
      ouverte={ouverte}
      onFermer={onFermer}
      titre="Nouvel utilisateur"
      sousTitre="L'API interdit la création directe d'un administrateur : promouvez le compte ensuite."
      pied={
        <>
          <Bouton variante="secondaire" onClick={onFermer} disabled={mutation.chargement}>
            Annuler
          </Bouton>
          <Bouton onClick={soumettre} enCours={mutation.chargement} icone="person_add">
            Créer le compte
          </Bouton>
        </>
      }
    >
      <form className="flex flex-col gap-5" onSubmit={soumettre} noValidate>
        {mutation.erreur && !mutation.erreur.estValidation && <BandeauErreur erreur={mutation.erreur} />}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <ChampTexte id="nouveau-prenom" label="Prénom" requis {...champ('prenom')} />
          <ChampTexte id="nouveau-nom" label="Nom" requis {...champ('nom')} />
        </div>
        <ChampTexte id="nouveau-email" label="Email" type="email" requis {...champ('email')} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <ChampTexte id="nouveau-mdp" label="Mot de passe" type="password" requis aide="8 caractères minimum" {...champ('mot_de_passe')} />
          <ChampTexte id="nouveau-mdp-confirmation" label="Confirmation" type="password" requis {...champ('mot_de_passe_confirmation')} />
        </div>
        <ChampSelection
          id="nouveau-role"
          label="Rôle"
          requis
          options={[
            { value: 'client', label: 'Client' },
            { value: 'vendeur', label: 'Vendeur' },
          ]}
          {...champ('role')}
        />
        {formulaire.role === 'vendeur' && (
          <ChampTexte id="nouveau-boutique" label="Nom de la boutique" requis {...champ('nom_boutique')} />
        )}
      </form>
    </Modale>
  )
}

export default function AdminUsers() {
  const { utilisateur: administrateur } = useAuth()
  const { succes } = useToasts()
  const [role, setRole] = useState('vendeur')
  const [recherche, setRecherche] = useState('')
  const rechercheDifferee = useDebounce(recherche, 400)
  const [actif, setActif] = useState('')
  const [page, setPage] = useState(1)
  const [modaleCreation, setModaleCreation] = useState(false)
  const [confirmation, setConfirmation] = useState(null)

  const { data, chargement, erreur, recharger } = useRequete(
    () =>
      api.admin.utilisateurs({
        role: role || undefined,
        q: rechercheDifferee || undefined,
        actif: actif === '' ? undefined : actif,
        page,
        per_page: 8,
      }),
    [role, rechercheDifferee, actif, page],
  )

  const compteurs = {
    vendeurs: useRequete(() => api.admin.utilisateurs({ role: 'vendeur', per_page: 1 }), []),
    clients: useRequete(() => api.admin.utilisateurs({ role: 'client', per_page: 1 }), []),
    administrateurs: useRequete(() => api.admin.utilisateurs({ role: 'administrateur', per_page: 1 }), []),
    desactives: useRequete(() => api.admin.utilisateurs({ actif: false, per_page: 1 }), []),
    produits: useRequete(() => api.produits.liste({ per_page: 1 }), []),
  }

  const mutation = useMutation(api.admin.modifierUtilisateur)

  useEffect(() => {
    setPage(1)
  }, [role, rechercheDifferee, actif])

  const rafraichirTout = () => {
    recharger()
    Object.values(compteurs).forEach((compteur) => compteur.recharger())
  }

  const appliquer = async (cible, modifications, message) => {
    const reponse = await mutation.executer(cible.id, modifications)
    if (!reponse) return
    succes(message)
    setConfirmation(null)
    rafraichirTout()
  }

  const exporterCsv = () => {
    const lignes = [
      ['id', 'prenom', 'nom', 'email', 'role', 'actif', 'date_inscription'],
      ...(data?.data ?? []).map((u) => [u.id, u.prenom, u.nom, u.email, u.role, u.actif ? 'oui' : 'non', u.date_inscription]),
    ]
    const csv = lignes.map((ligne) => ligne.map((valeur) => `"${String(valeur ?? '').replace(/"/g, '""')}"`).join(';')).join('\n')
    const lien = document.createElement('a')
    lien.href = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8;' }))
    lien.download = `alafosa-utilisateurs-page-${data?.meta?.current_page ?? 1}.csv`
    lien.click()
    URL.revokeObjectURL(lien.href)
    succes('Export CSV généré.')
  }

  const cartes = [
    {
      label: 'Vendeurs',
      valeur: compteurs.vendeurs.data?.meta?.total,
      icone: 'storefront',
      iconeClasse: 'bg-secondary-container text-on-secondary-container',
      badge: 'Comptes boutiques',
      badgeClasse: 'text-tertiary bg-tertiary-fixed/30',
    },
    {
      label: 'Clients',
      valeur: compteurs.clients.data?.meta?.total,
      icone: 'group',
      iconeClasse: 'bg-tertiary-container text-on-tertiary-container',
      badge: 'Acheteurs',
      badgeClasse: 'text-tertiary bg-tertiary-fixed/30',
    },
    {
      label: 'Administrateurs',
      valeur: compteurs.administrateurs.data?.meta?.total,
      icone: 'admin_panel_settings',
      iconeClasse: 'bg-primary-container text-on-primary-container',
      badge: 'Accès complet',
      badgeClasse: 'text-primary bg-primary-container/20',
      halo: true,
    },
    {
      label: 'Comptes désactivés',
      valeur: compteurs.desactives.data?.meta?.total,
      icone: 'person_off',
      iconeClasse: 'bg-error-container text-on-error-container',
      badge: 'À examiner',
      badgeClasse: 'text-error bg-error/10',
      alerte: true,
    },
  ]

  return (
    <div className="flex flex-col w-full px-8 pb-12 gap-12">
      <div className="flex flex-wrap items-end justify-between gap-6 pt-8 border-b-4 border-primary-fixed-dim/30 pb-4">
        <div>
          <span className="text-label-md font-label-md text-primary tracking-[0.2em] uppercase block mb-2">Alafosa Central</span>
          <h1 className="text-display-lg font-display-lg text-on-surface">Global Administration</h1>
        </div>
        <div className="flex gap-4">
          <Bouton variante="secondaire" icone="download" onClick={exporterCsv} disabled={!data?.data?.length}>
            Exporter (CSV)
          </Bouton>
          <Bouton icone="add" onClick={() => setModaleCreation(true)}>
            Add User
          </Bouton>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cartes.map((carte) => (
          <div
            key={carte.label}
            className={`rounded-2xl p-6 shadow-sm border hover:-translate-y-1 transition-transform duration-300 relative overflow-hidden group ${
              carte.alerte ? 'bg-error-container/30 border-error/20' : 'bg-surface-container-lowest border-outline-variant/20'
            }`}
          >
            {carte.halo && (
              <div className="absolute -right-12 -top-12 w-32 h-32 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-colors"></div>
            )}
            <div className="flex justify-between items-start mb-6 relative z-10">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${carte.iconeClasse}`}>
                <Icon name={carte.icone} />
              </div>
              <span className={`flex items-center text-label-sm font-label-sm px-2 py-1 rounded-full ${carte.badgeClasse}`}>
                {carte.badge}
              </span>
            </div>
            <p className="text-on-surface-variant text-body-md font-body-md mb-1 relative z-10">{carte.label}</p>
            <p className="text-headline-md font-headline-md text-on-surface relative z-10">
              {carte.valeur === undefined ? '…' : formatNombre(carte.valeur)}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-3xl shadow-sm border border-outline-variant/20 overflow-hidden flex flex-col">
          <div className="p-6 border-b border-outline-variant/20 flex flex-wrap items-center justify-between gap-4 bg-surface-container-low/50">
            <h2 className="text-headline-sm font-headline-sm text-on-surface">User Management</h2>
            <div className="flex bg-surface-variant rounded-full p-1 border border-outline-variant/30">
              {ONGLETS.map((onglet) => (
                <button
                  key={onglet.libelle}
                  type="button"
                  onClick={() => setRole(onglet.cle)}
                  className={
                    role === onglet.cle
                      ? 'px-6 py-2 rounded-full bg-surface-container-lowest text-on-surface shadow-sm text-label-md font-label-md transition-all'
                      : 'px-6 py-2 rounded-full text-on-surface-variant hover:text-on-surface text-label-md font-label-md transition-all'
                  }
                >
                  {onglet.libelle}
                </button>
              ))}
            </div>
          </div>

          <div className="px-6 py-4 flex flex-wrap items-center gap-4 border-b border-outline-variant/20">
            <div className="relative flex-1 min-w-[200px]">
              <Icon name="search" className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]" />
              <input
                className="w-full bg-surface-container rounded-full py-2.5 pl-11 pr-4 font-body-md text-body-md focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Nom, prénom ou email…"
                type="search"
                value={recherche}
                onChange={(evenement) => setRecherche(evenement.target.value)}
              />
            </div>
            <select
              className="bg-surface-container rounded-full px-4 py-2.5 font-body-md text-body-md text-on-surface focus:outline-none cursor-pointer"
              value={actif}
              onChange={(evenement) => setActif(evenement.target.value)}
            >
              <option value="">Tous les statuts</option>
              <option value="true">Actifs</option>
              <option value="false">Désactivés</option>
            </select>
          </div>

          {erreur && (
            <div className="p-6">
              <EtatErreur erreur={erreur} onReessayer={recharger} />
            </div>
          )}

          {!erreur && (
            <div className="overflow-x-auto defilement-x">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-secondary-container/20 text-on-surface-variant text-label-sm font-label-sm uppercase tracking-wider">
                    <th className="py-4 px-6 font-medium">User</th>
                    <th className="py-4 px-6 font-medium">Role</th>
                    <th className="py-4 px-6 font-medium">Status</th>
                    <th className="py-4 px-6 font-medium">Date Joined</th>
                    <th className="py-4 px-6 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="text-body-md font-body-md text-on-surface divide-y divide-outline-variant/10">
                  {chargement &&
                    Array.from({ length: 4 }).map((_, index) => (
                      <tr key={index}>
                        <td className="py-4 px-6" colSpan={5}>
                          <Squelette className="h-10" />
                        </td>
                      </tr>
                    ))}

                  {!chargement &&
                    (data?.data ?? []).map((compte) => {
                      const soiMeme = compte.id === administrateur?.id
                      return (
                        <tr key={compte.id} className="hover:bg-surface-container-low/50 transition-colors group">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold font-headline-sm shrink-0">
                                {initiales(compte.nom, compte.prenom)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium truncate">
                                  {nomComplet(compte)}
                                  {soiMeme && <span className="text-label-sm text-primary"> (vous)</span>}
                                </p>
                                <p className="text-label-sm font-label-sm text-on-surface-variant truncate">{compte.email}</p>
                                {compte.boutique && (
                                  <p className="text-label-sm font-label-sm text-on-surface-variant/70 truncate">
                                    {compte.boutique.nom_boutique}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-on-surface-variant">{ROLES[compte.role] ?? compte.role}</td>
                          <td className="py-4 px-6">
                            <BadgeActif actif={compte.actif} />
                          </td>
                          <td className="py-4 px-6 text-on-surface-variant">{formatDate(compte.date_inscription)}</td>
                          <td className="py-4 px-6 text-right">
                            <MenuActions
                              actions={[
                                {
                                  libelle: compte.actif ? 'Désactiver le compte' : 'Réactiver le compte',
                                  icone: compte.actif ? 'person_off' : 'person_check',
                                  danger: compte.actif,
                                  desactive: soiMeme,
                                  onClick: () =>
                                    setConfirmation({
                                      cible: compte,
                                      modifications: { actif: !compte.actif },
                                      titre: compte.actif ? 'Désactiver ce compte ?' : 'Réactiver ce compte ?',
                                      message: compte.actif
                                        ? `Tous les tokens de ${nomComplet(compte)} seront révoqués par l'API.`
                                        : `${nomComplet(compte)} pourra se reconnecter immédiatement.`,
                                      libelleConfirmer: compte.actif ? 'Désactiver' : 'Réactiver',
                                      variante: compte.actif ? 'danger' : 'primaire',
                                      succes: compte.actif ? 'Compte désactivé.' : 'Compte réactivé.',
                                    }),
                                },
                                ...['client', 'vendeur', 'administrateur']
                                  .filter((cible) => cible !== compte.role)
                                  .map((cible) => ({
                                    libelle: `Passer en ${ROLES[cible].toLowerCase()}`,
                                    icone: 'swap_horiz',
                                    desactive: soiMeme,
                                    onClick: () =>
                                      setConfirmation({
                                        cible: compte,
                                        modifications: { role: cible },
                                        titre: `Changer le rôle de ${nomComplet(compte)} ?`,
                                        message:
                                          cible === 'vendeur'
                                            ? "Aucune boutique n'est créée automatiquement : le vendeur devra la renseigner."
                                            : `Le compte deviendra ${ROLES[cible].toLowerCase()}. Boutique et produits existants sont conservés.`,
                                        libelleConfirmer: 'Changer le rôle',
                                        variante: 'primaire',
                                        succes: 'Rôle mis à jour.',
                                      }),
                                  })),
                              ]}
                            />
                          </td>
                        </tr>
                      )
                    })}

                  {!chargement && (data?.data ?? []).length === 0 && (
                    <tr>
                      <td colSpan={5}>
                        <EtatVide icone="person_search" titre="Aucun compte" message="Aucun utilisateur ne correspond à ces filtres." />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="p-4 border-t border-outline-variant/20 bg-surface-container-lowest">
            <Pagination meta={data?.meta} onChangerPage={setPage} libelleObjet="comptes" />
          </div>
        </div>

        <div className="flex flex-col gap-8">
          <div className="bg-surface-container-lowest rounded-3xl p-8 shadow-sm border border-outline-variant/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-secondary-container/20 rounded-bl-full -z-10"></div>
            <h2 className="text-headline-sm font-headline-sm text-on-surface mb-6">Santé de la plateforme</h2>
            <div className="space-y-6">
              {(() => {
                const total =
                  (compteurs.vendeurs.data?.meta?.total ?? 0) +
                  (compteurs.clients.data?.meta?.total ?? 0) +
                  (compteurs.administrateurs.data?.meta?.total ?? 0)
                const desactives = compteurs.desactives.data?.meta?.total ?? 0
                const actifs = Math.max(total - desactives, 0)
                const pourcentage = total ? Math.round((actifs / total) * 100) : 0
                return (
                  <div>
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-body-md font-body-md text-on-surface-variant">Comptes actifs</span>
                      <span className="text-headline-sm font-headline-sm text-on-surface">{formatNombre(actifs)}</span>
                    </div>
                    <div className="w-full bg-surface-variant h-2 rounded-full overflow-hidden">
                      <div className="bg-tertiary h-full rounded-full transition-all duration-700" style={{ width: `${pourcentage}%` }}></div>
                    </div>
                    <p className="text-label-sm font-label-sm text-on-surface-variant mt-2 text-right">
                      {pourcentage}% des {formatNombre(total)} comptes
                    </p>
                  </div>
                )
              })()}

              <div className="pt-6 border-t border-outline-variant/30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-on-surface shadow-sm">
                    <Icon name="inventory_2" className="text-[20px]" />
                  </div>
                  <div>
                    <p className="text-label-md font-label-md text-on-surface">Catalogue</p>
                    <p className="text-label-sm font-label-sm text-on-surface-variant">Produits publiés</p>
                  </div>
                </div>
                <span className="text-headline-sm font-headline-sm text-on-surface">
                  {compteurs.produits.data?.meta?.total === undefined ? '…' : formatNombre(compteurs.produits.data.meta.total)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-on-surface shadow-sm">
                    <Icon name="api" className="text-[20px]" />
                  </div>
                  <div>
                    <p className="text-label-md font-label-md text-on-surface">API</p>
                    <p className="text-label-sm font-label-sm text-on-surface-variant">{erreur ? 'Injoignable' : 'Réponses nominales'}</p>
                  </div>
                </div>
                <span className="flex items-center gap-2 text-label-md font-label-md text-tertiary">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-tertiary opacity-40"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-tertiary"></span>
                  </span>
                  {erreur ? 'Erreur' : 'En ligne'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-primary text-on-primary rounded-3xl p-8 shadow-lg relative overflow-hidden group">
            <div className="absolute inset-0 opacity-10 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PHBhdGggZD0iTTAgMGwyMCAyME0yMCAwbC0yMCAyMCIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjEiIGZpbGw9Im5vbmUiLz48L3N2Zz4=')]"></div>
            <h3 className="text-headline-sm font-headline-sm mb-2 relative z-10">Catégories du catalogue</h3>
            <p className="text-body-md font-body-md text-on-primary/80 mb-6 relative z-10">
              Structurez l’offre des artisans : créez, renommez ou retirez une catégorie.
            </p>
            <Link
              to="/admin/categories"
              className="bg-surface text-primary px-6 py-3 rounded-full text-label-md font-label-md hover:bg-surface-container transition-colors relative z-10 w-full flex justify-between items-center group-hover:shadow-md"
            >
              Gérer les catégories
              <Icon name="arrow_forward" className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </div>

      <ModaleNouvelUtilisateur ouverte={modaleCreation} onFermer={() => setModaleCreation(false)} onCree={rafraichirTout} />

      <ModaleConfirmation
        ouverte={Boolean(confirmation)}
        onFermer={() => setConfirmation(null)}
        onConfirmer={() => appliquer(confirmation.cible, confirmation.modifications, confirmation.succes)}
        enCours={mutation.chargement}
        titre={confirmation?.titre}
        message={confirmation?.message}
        libelleConfirmer={confirmation?.libelleConfirmer}
        variante={confirmation?.variante}
      />
    </div>
  )
}
