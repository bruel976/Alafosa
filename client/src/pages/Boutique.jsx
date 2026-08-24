import { useState } from 'react'
import { useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import CarteProduit from '../components/CarteProduit.jsx'
import Pagination from '../components/ui/Pagination.jsx'
import { Chargement, EtatErreur, EtatVide } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { api } from '../api/index.js'
import { useRequete } from '../hooks/useRequete.js'
import { formatDate, formatNombre, nomComplet } from '../lib/format.js'

export default function Boutique() {
  const { id } = useParams()
  const [page, setPage] = useState(1)
  const { data, chargement, erreur, recharger } = useRequete(
    () => api.boutiques.detail(id, { page, per_page: 9 }),
    [id, page],
  )

  if (chargement) return <Chargement libelle="Chargement de la boutique…" />
  if (erreur) {
    return (
      <div className="max-w-container-max mx-auto px-margin-mobile lg:px-margin-desktop py-12">
        <EtatErreur erreur={erreur} onReessayer={recharger} />
      </div>
    )
  }

  const boutique = data.data
  const produits = data.produits

  return (
    <div className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-12 flex flex-col gap-10">
      <div className="rounded-3xl bg-tertiary-container p-8 sm:p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-tertiary/30 to-transparent"></div>
        <div className="relative z-10 flex flex-col gap-4">
          <span className="text-label-md font-label-md text-on-tertiary-container/80 tracking-[0.2em] uppercase">
            Boutique artisanale
          </span>
          <h1 className="text-display-lg-mobile md:text-display-lg font-display-lg text-on-tertiary-container">
            {boutique.nom_boutique}
          </h1>
          <p className="font-body-lg text-body-lg text-on-tertiary-container/90 max-w-2xl">
            {boutique.description || 'Cet artisan n’a pas encore rédigé de présentation.'}
          </p>
          <div className="flex flex-wrap items-center gap-6 mt-2 font-label-md text-label-md text-on-tertiary-container">
            <span className="flex items-center gap-2">
              <Icon name="person" className="text-[18px]" />
              {nomComplet(boutique.vendeur) || 'Artisan'}
            </span>
            <span className="flex items-center gap-2">
              <Icon name="inventory_2" className="text-[18px]" />
              {formatNombre(boutique.produits_count)} pièce(s)
            </span>
            <span className="flex items-center gap-2">
              <Icon name="event" className="text-[18px]" />
              Depuis {formatDate(boutique.date_creation)}
            </span>
          </div>
        </div>
      </div>

      <SeparateurLamba />

      {produits.data.length === 0 ? (
        <EtatVide icone="inventory_2" titre="Aucun produit en ligne" message="Cette boutique n’a pas encore publié de pièce." />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-12">
            {produits.data.map((produit) => (
              <CarteProduit key={produit.id} produit={produit} />
            ))}
          </div>
          <Pagination meta={produits.meta} onChangerPage={setPage} libelleObjet="produits" />
        </>
      )}
    </div>
  )
}
