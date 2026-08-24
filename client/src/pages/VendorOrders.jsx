import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Bouton from '../components/ui/Bouton.jsx'
import { BadgeStatutCommande } from '../components/ui/Badge.jsx'
import Pagination from '../components/ui/Pagination.jsx'
import { BandeauErreur, EtatErreur, EtatVide, Squelette } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { api } from '../api/index.js'
import { useMutation, useRequete } from '../hooks/useRequete.js'
import { useToasts } from '../context/ToastContext.jsx'
import { formatDate, formatMontant, formatNombre, initiales, nomComplet } from '../lib/format.js'
import { libelleStatutCommande } from '../lib/statuts.js'

const ORDRE_PIPELINE = ['en_attente', 'confirmee', 'en_preparation', 'expediee', 'livree', 'annulee']

export default function VendorOrders() {
  const navigate = useNavigate()
  const { succes } = useToasts()
  const [page, setPage] = useState(1)
  const [statutFiltre, setStatutFiltre] = useState(null)
  const [numero, setNumero] = useState('')
  const [commande, setCommande] = useState(null)

  const stats = useRequete(() => api.boutiques.statistiques(), [])
  const liste = useRequete(
    () => api.commandes.listeVendeur({ page, per_page: 10, statut: statutFiltre ?? undefined }),
    [page, statutFiltre],
  )
  const recherche = useMutation(api.commandes.detailVendeur)
  const mutationStatut = useMutation(api.commandes.changerStatut)

  const chercher = async (evenement) => {
    evenement.preventDefault()
    if (!numero.trim()) return
    const reponse = await recherche.executer(numero.trim())
    setCommande(reponse?.data ?? null)
  }

  const changerStatut = async (statut) => {
    const reponse = await mutationStatut.executer(commande.id, statut)
    if (!reponse) return
    const rechargee = await recherche.executer(commande.id)
    setCommande(rechargee?.data ?? null)
    succes(`Commande #${commande.id} → ${libelleStatutCommande(statut)}.`)
    liste.recharger()
    stats.recharger()
  }

  const basculerFiltre = (statut) => {
    setStatutFiltre((actuel) => (actuel === statut ? null : statut))
    setPage(1)
  }

  const repartition = stats.data?.data?.commandes_par_statut ?? {}

  return (
    <div className="flex flex-col w-full px-8 py-10 gap-10">
      <div className="w-full max-w-7xl mx-auto flex flex-col gap-10">
        <div className="flex flex-col gap-2">
          <span className="text-label-md font-label-md text-primary tracking-[0.2em] uppercase">Boutique</span>
          <h1 className="font-display-lg text-display-lg text-on-surface">Commandes</h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Faites avancer vos commandes selon la machine à états de l’API.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {ORDRE_PIPELINE.map((statut) => (
            <button
              key={statut}
              type="button"
              onClick={() => basculerFiltre(statut)}
              aria-pressed={statutFiltre === statut}
              className={`rounded-2xl p-5 shadow-sm flex flex-col gap-2 text-left transition-colors ${
                statutFiltre === statut
                  ? 'bg-primary-container ring-2 ring-primary'
                  : 'bg-surface-container hover:bg-surface-container-high'
              }`}
            >
              <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                {libelleStatutCommande(statut)}
              </span>
              <span className="font-headline-md text-headline-md text-on-surface">
                {stats.chargement ? '…' : formatNombre(repartition[statut] ?? 0)}
              </span>
            </button>
          ))}
        </div>

        <SeparateurLamba />

        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-sm p-6 flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Ouvrir une commande</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Saisissez un numéro de commande concernant votre boutique.
            </p>
          </div>
          <form className="flex flex-wrap items-center gap-3" onSubmit={chercher}>
            <div className="relative flex-1 min-w-[220px]">
              <Icon name="tag" className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]" />
              <input
                className="w-full bg-surface border border-outline-variant/60 rounded-full py-2.5 pl-11 pr-4 font-body-md text-body-md focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Numéro de commande (ex. 9082)"
                inputMode="numeric"
                value={numero}
                onChange={(evenement) => setNumero(evenement.target.value)}
              />
            </div>
            <Bouton type="submit" icone="search" enCours={recherche.chargement}>
              Rechercher
            </Bouton>
          </form>
          {recherche.erreur && <BandeauErreur erreur={recherche.erreur} />}

          {commande && (
            <div className="rounded-2xl bg-surface-container p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                    Commande #{commande.id}
                  </span>
                  <span className="font-headline-sm text-headline-sm text-on-surface">
                    {nomComplet(commande.client) || 'Client'} — {formatDate(commande.date_commande)}
                  </span>
                  <BadgeStatutCommande statut={commande.statut} className="mt-1 self-start" />
                </div>
                <div className="text-right">
                  <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                    Votre boutique
                  </p>
                  <p className="font-headline-md text-headline-md text-on-surface">
                    {formatMontant(commande.montant_boutique, commande.devise)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {(commande.transitions_autorisees ?? []).map((statut) => (
                  <Bouton
                    key={statut}
                    variante={statut === 'annulee' ? 'danger' : 'primaire'}
                    enCours={mutationStatut.chargement}
                    onClick={() => changerStatut(statut)}
                    icone={statut === 'annulee' ? 'cancel' : 'arrow_forward'}
                  >
                    {libelleStatutCommande(statut)}
                  </Bouton>
                ))}
                {(commande.transitions_autorisees ?? []).length === 0 && (
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    Statut final : aucune transition possible.
                  </p>
                )}
                <Bouton variante="fantome" icone="open_in_new" onClick={() => navigate(`/vendor/orders/${commande.id}`)}>
                  Voir le détail
                </Bouton>
              </div>
              {mutationStatut.erreur && <BandeauErreur erreur={mutationStatut.erreur} />}
            </div>
          )}
        </div>

        <div className="bg-surface-container rounded-2xl shadow-sm overflow-hidden">
          <div className="p-6 pb-4 flex justify-between items-center bg-surface-container-low border-b border-outline-variant/30">
            <div className="flex items-center gap-3">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Commandes de la boutique</h2>
              {statutFiltre && (
                <button
                  type="button"
                  onClick={() => basculerFiltre(statutFiltre)}
                  className="font-label-sm text-label-sm text-primary underline"
                >
                  Filtre : {libelleStatutCommande(statutFiltre)} — retirer
                </button>
              )}
            </div>
            {!liste.erreur && (
              <Bouton variante="discret" icone="refresh" taille="sm" onClick={liste.recharger}>
                Actualiser
              </Bouton>
            )}
          </div>

          {liste.chargement && <Squelette className="h-40 m-6" />}
          {liste.erreur && (
            <div className="p-6">
              <EtatErreur erreur={liste.erreur} />
            </div>
          )}

          {!liste.chargement && !liste.erreur && (
            <>
              <div className="overflow-x-auto defilement-x">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-high/50 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                      <th className="p-4 pl-6 font-medium">Commande</th>
                      <th className="p-4 font-medium">Date</th>
                      <th className="p-4 font-medium">Client</th>
                      <th className="p-4 font-medium">Articles</th>
                      <th className="p-4 font-medium">Statut</th>
                      <th className="p-4 pr-6 font-medium text-right">Votre part</th>
                    </tr>
                  </thead>
                  <tbody className="font-body-md text-body-md text-on-surface divide-y divide-outline-variant/20">
                    {(liste.data?.data ?? []).map((ligne) => (
                      <tr
                        key={ligne.id}
                        className="hover:bg-surface-container-high/30 transition-colors cursor-pointer"
                        onClick={() => navigate(`/vendor/orders/${ligne.id}`)}
                      >
                        <td className="p-4 pl-6 font-label-md">#{ligne.id}</td>
                        <td className="p-4 text-on-surface-variant">{formatDate(ligne.date_commande)}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center font-label-md text-on-secondary-container">
                              {initiales(ligne.client?.nom, ligne.client?.prenom)}
                            </div>
                            <span>{nomComplet(ligne.client) || '—'}</span>
                          </div>
                        </td>
                        <td className="p-4 text-on-surface-variant">{ligne.articles_boutique ?? ligne.lignes_count ?? 0}</td>
                        <td className="p-4">
                          <BadgeStatutCommande statut={ligne.statut} />
                        </td>
                        <td className="p-4 pr-6 text-right font-label-md">
                          {formatMontant(ligne.montant_boutique, ligne.devise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {(liste.data?.data ?? []).length === 0 ? (
                <EtatVide
                  icone="receipt_long"
                  titre="Aucune commande"
                  message={
                    statutFiltre
                      ? `Aucune commande au statut « ${libelleStatutCommande(statutFiltre)} ».`
                      : 'Vos ventes apparaîtront ici.'
                  }
                />
              ) : (
                <div className="px-6 py-4 border-t border-outline-variant/20 bg-surface-container-low">
                  <Pagination meta={liste.data.meta} onChangerPage={setPage} libelleObjet="commandes" />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
