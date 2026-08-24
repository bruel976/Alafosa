import { useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Bouton from '../components/ui/Bouton.jsx'
import Badge, { BadgeStatutCommande } from '../components/ui/Badge.jsx'
import { Chargement, EtatErreur } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { api } from '../api/index.js'
import { useMutation, useRequete } from '../hooks/useRequete.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToasts } from '../context/ToastContext.jsx'
import { formatDate, formatMontant, nomComplet } from '../lib/format.js'
import { libelleStatutCommande, libelleStatutLivraison } from '../lib/statuts.js'

export default function CommandeDetail({ base = '/mes-commandes' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { estVendeur } = useAuth()
  const { succes } = useToasts()
  const { data, chargement, erreur, recharger } = useRequete(
    () => (estVendeur ? api.commandes.detailVendeur(id) : api.commandes.detail(id)),
    [id, estVendeur],
  )
  const mutationStatut = useMutation(api.commandes.changerStatut)

  if (chargement) return <Chargement libelle="Chargement de la commande…" />
  if (erreur) {
    return (
      <div className="max-w-container-max mx-auto px-margin-mobile lg:px-margin-desktop py-12">
        <EtatErreur erreur={erreur} onReessayer={recharger} />
      </div>
    )
  }

  const commande = data.data
  const vueBoutique = commande.montant_total === undefined

  const changerStatut = async (statut) => {
    const reponse = await mutationStatut.executer(commande.id, statut)
    if (!reponse) return
    recharger()
    succes(`Commande #${commande.id} → ${libelleStatutCommande(statut)}.`)
  }

  return (
    <div className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-12 flex flex-col gap-8">
      <button
        className="flex items-center gap-2 font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors"
        onClick={() => navigate(base)}
        type="button"
      >
        <Icon name="arrow_back" className="text-[18px]" />
        Retour
      </button>

      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <span className="text-label-md font-label-md text-primary tracking-[0.2em] uppercase">
            Commande #{commande.id}
          </span>
          <h1 className="text-headline-md font-headline-md text-on-surface">{formatDate(commande.date_commande)}</h1>
          <BadgeStatutCommande statut={commande.statut} />
        </div>
        <div className="text-right">
          <p className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
            {vueBoutique ? 'Montant de votre boutique' : 'Montant total'}
          </p>
          <p className="font-display-lg text-display-lg-mobile text-on-surface">
            {formatMontant(vueBoutique ? commande.montant_boutique : commande.montant_total, commande.devise)}
          </p>
        </div>
      </div>
      <SeparateurLamba />

      {estVendeur && (
        <div className="bg-surface-container rounded-2xl p-6 shadow-sm flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[220px]">
            <p className="font-headline-sm text-headline-sm text-on-surface">Faire avancer la commande</p>
            <p className="font-body-md text-body-md text-on-surface-variant">
              {commande.transitions_autorisees?.length
                ? 'Transitions autorisées par la machine à états de l’API.'
                : 'Aucune transition possible depuis cet état (état final).'}
            </p>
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
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-outline-variant/20 bg-surface-container-low/50">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Articles</h2>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-secondary-container/20 text-on-surface-variant text-label-sm font-label-sm uppercase tracking-wider">
                <th className="py-3 px-6 font-medium">Produit</th>
                <th className="py-3 px-6 font-medium">Prix unitaire</th>
                <th className="py-3 px-6 font-medium">Quantité</th>
                <th className="py-3 px-6 font-medium text-right">Sous-total</th>
              </tr>
            </thead>
            <tbody className="text-body-md font-body-md text-on-surface divide-y divide-outline-variant/10">
              {commande.lignes.map((ligne) => (
                <tr key={ligne.id}>
                  <td className="py-4 px-6">{ligne.produit?.nom}</td>
                  <td className="py-4 px-6 text-on-surface-variant">{formatMontant(ligne.prix_unitaire)}</td>
                  <td className="py-4 px-6 text-on-surface-variant">{ligne.quantite}</td>
                  <td className="py-4 px-6 text-right font-label-md">{formatMontant(ligne.sous_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-6 py-4 bg-surface-container-low border-t border-outline-variant/20 flex flex-col gap-2 font-body-md text-body-md">
            {vueBoutique ? (
              <div className="flex justify-between">
                <span className="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">
                  Total de votre boutique
                </span>
                <span className="font-headline-sm text-headline-sm text-on-surface">
                  {formatMontant(commande.montant_boutique, commande.devise)}
                </span>
              </div>
            ) : (
              <>
                <div className="flex justify-between text-on-surface-variant">
                  <span>Frais de livraison</span>
                  <span className="text-on-surface">{formatMontant(commande.frais_livraison, commande.devise)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">
                    Total
                  </span>
                  <span className="font-headline-sm text-headline-sm text-on-surface">
                    {formatMontant(commande.montant_total, commande.devise)}
                  </span>
                </div>
              </>
            )}
            {vueBoutique && (
              <p className="font-label-sm text-label-sm text-on-surface-variant">
                Cette commande peut contenir des articles d’autres boutiques, qui ne vous sont pas communiqués.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="bg-surface-container rounded-2xl p-6 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Livraison</h2>
            <div className="flex flex-col gap-3 font-body-md text-body-md text-on-surface-variant">
              <p className="text-on-surface">{commande.adresse_livraison}</p>
              <div className="flex items-center justify-between">
                <span>Transporteur</span>
                <span className="text-on-surface">{commande.livraison?.transporteur ?? '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Statut</span>
                <Badge classe="bg-surface-variant text-on-surface-variant">
                  {libelleStatutLivraison(commande.livraison?.statut_livraison)}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Envoi</span>
                <span className="text-on-surface">{formatDate(commande.livraison?.date_envoi)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Livraison estimée</span>
                <span className="text-on-surface">{formatDate(commande.livraison?.date_livraison_estimee)}</span>
              </div>
            </div>
          </div>

          {commande.client && (
            <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/20 flex flex-col gap-3">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Client</h2>
              <p className="font-body-md text-body-md text-on-surface">{nomComplet(commande.client)}</p>
              {commande.client.email && (
                <p className="font-label-sm text-label-sm text-on-surface-variant">{commande.client.email}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
