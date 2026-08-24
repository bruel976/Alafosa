import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { BadgeStatutCommande } from '../components/ui/Badge.jsx'
import Pagination from '../components/ui/Pagination.jsx'
import { Chargement, EtatErreur, EtatVide } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { api } from '../api/index.js'
import { useRequete } from '../hooks/useRequete.js'
import { formatDate, formatMontant } from '../lib/format.js'
import { libelleStatutLivraison } from '../lib/statuts.js'

export default function MesCommandes() {
  const [page, setPage] = useState(1)
  const { data, chargement, erreur, recharger } = useRequete(() => api.commandes.liste({ page, per_page: 10 }), [page])

  return (
    <div className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-12 flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <span className="text-label-md font-label-md text-primary tracking-[0.2em] uppercase">Mon compte</span>
        <h1 className="text-display-lg-mobile md:text-display-lg font-display-lg text-on-surface">Mes commandes</h1>
      </div>
      <SeparateurLamba />

      {chargement && <Chargement libelle="Chargement de vos commandes…" />}
      {erreur && <EtatErreur erreur={erreur} onReessayer={recharger} />}

      {!chargement && !erreur && data?.data?.length === 0 && (
        <EtatVide
          icone="receipt_long"
          titre="Aucune commande"
          message="Vos commandes apparaîtront ici dès votre premier achat."
          action={
            <Link
              to="/catalogue"
              className="mt-2 px-6 py-3 rounded-full bg-primary text-on-primary hover:bg-on-primary-fixed-variant shadow-md font-label-md text-label-md transition-all flex items-center gap-2"
            >
              Découvrir le catalogue
              <Icon name="arrow_forward" className="text-[18px]" />
            </Link>
          }
        />
      )}

      {!chargement && !erreur && data?.data?.length > 0 && (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-sm overflow-hidden">
          <div className="overflow-x-auto defilement-x">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary-container/20 text-on-surface-variant text-label-sm font-label-sm uppercase tracking-wider">
                  <th className="py-4 px-6 font-medium">Commande</th>
                  <th className="py-4 px-6 font-medium">Date</th>
                  <th className="py-4 px-6 font-medium">Articles</th>
                  <th className="py-4 px-6 font-medium">Statut</th>
                  <th className="py-4 px-6 font-medium">Livraison</th>
                  <th className="py-4 px-6 font-medium text-right">Total</th>
                  <th className="py-4 px-6"></th>
                </tr>
              </thead>
              <tbody className="text-body-md font-body-md text-on-surface divide-y divide-outline-variant/10">
                {data.data.map((commande) => (
                  <tr key={commande.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-4 px-6 font-label-md">#{commande.id}</td>
                    <td className="py-4 px-6 text-on-surface-variant">{formatDate(commande.date_commande)}</td>
                    <td className="py-4 px-6 text-on-surface-variant">{commande.lignes_count ?? commande.lignes?.length ?? 0}</td>
                    <td className="py-4 px-6">
                      <BadgeStatutCommande statut={commande.statut} />
                    </td>
                    <td className="py-4 px-6 text-on-surface-variant">
                      {libelleStatutLivraison(commande.livraison?.statut_livraison)}
                    </td>
                    <td className="py-4 px-6 text-right font-label-md">
                      {formatMontant(commande.montant_total, commande.devise)}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <Link
                        className="inline-flex items-center gap-1 font-label-md text-label-md text-primary hover:text-primary-container transition-colors"
                        to={`/mes-commandes/${commande.id}`}
                      >
                        Détail
                        <Icon name="arrow_forward" className="text-[16px]" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-6 py-4 border-t border-outline-variant/20 bg-surface-container-low">
            <Pagination meta={data.meta} onChangerPage={setPage} libelleObjet="commandes" />
          </div>
        </div>
      )}
    </div>
  )
}
