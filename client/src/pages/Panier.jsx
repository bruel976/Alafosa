import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Bouton, { BoutonIcone } from '../components/ui/Bouton.jsx'
import { ChampTexte } from '../components/ui/Champ.jsx'
import { BandeauErreur, EtatVide } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { api } from '../api/index.js'
import { useMutation } from '../hooks/useRequete.js'
import { usePanier } from '../context/PanierContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToasts } from '../context/ToastContext.jsx'
import { formatDate, formatMontant } from '../lib/format.js'

export default function Panier() {
  const { lignes, definirQuantite, retirer, vider, versApi, estVide, sousTotal } = usePanier()
  const { utilisateur, estConnecte, estClient } = useAuth()
  const { succes } = useToasts()
  const navigate = useNavigate()
  const [adresse, setAdresse] = useState(utilisateur?.adresse_livraison ?? '')
  const [estimation, setEstimation] = useState(null)

  const mutationEstimation = useMutation(api.commandes.estimation)
  const mutationCommande = useMutation(api.commandes.creer)

  useEffect(() => {
    setAdresse(utilisateur?.adresse_livraison ?? '')
  }, [utilisateur])

  useEffect(() => {
    if (estVide || !estClient) {
      setEstimation(null)
      return
    }
    let annule = false
    mutationEstimation.executer({ lignes: versApi() }).then((resultat) => {
      if (!annule && resultat) setEstimation(resultat)
    })
    return () => {
      annule = true
    }
  }, [lignes, estClient])

  const confirmer = async () => {
    const reponse = await mutationCommande.executer({ lignes: versApi(), adresse_livraison: adresse || undefined })
    if (!reponse) return
    vider()
    succes(`Commande #${reponse.commande.id} enregistrée.`)
    navigate(`/mes-commandes/${reponse.commande.id}`)
  }

  if (estVide) {
    return (
      <div className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-16">
        <EtatVide
          icone="shopping_bag"
          titre="Votre panier est vide"
          message="Parcourez le catalogue et ajoutez les pièces qui vous plaisent."
          action={
            <Bouton className="mt-2" iconeApres="arrow_forward" onClick={() => navigate('/catalogue')}>
              Découvrir le catalogue
            </Bouton>
          }
        />
      </div>
    )
  }

  const lignesEstimees = estimation?.lignes ?? []
  const erreurStock = mutationCommande.erreur?.code === 'StockInsuffisantException'

  return (
    <div className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-12 flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <span className="text-label-md font-label-md text-primary tracking-[0.2em] uppercase">Panier</span>
        <h1 className="text-display-lg-mobile md:text-display-lg font-display-lg text-on-surface">Votre sélection</h1>
      </div>
      <SeparateurLamba />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-sm divide-y divide-outline-variant/20">
          {lignes.map((ligne) => {
            const details = lignesEstimees.find((l) => l.produit_id === ligne.produit_id)
            const insuffisant = details && !details.stock_suffisant
            return (
              <div key={ligne.produit_id} className="p-5 flex items-center gap-5">
                <Link
                  to={`/produits/${ligne.produit_id}`}
                  className="w-20 h-20 rounded-xl overflow-hidden bg-surface-container shrink-0"
                >
                  <img
                    className="w-full h-full object-cover"
                    alt={ligne.apercu?.nom ?? 'Produit'}
                    src={ligne.apercu?.photo || '/images/product-panier-raphia.jpg'}
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link className="font-headline-sm text-headline-sm text-on-surface hover:text-primary transition-colors" to={`/produits/${ligne.produit_id}`}>
                    {details?.nom ?? ligne.apercu?.nom}
                  </Link>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    {formatMontant(details?.prix_unitaire ?? ligne.apercu?.prix)} l'unité
                    {ligne.apercu?.boutique ? ` · ${ligne.apercu.boutique}` : ''}
                  </p>
                  {insuffisant && (
                    <p className="font-label-sm text-label-sm text-error flex items-center gap-1 mt-1">
                      <Icon name="error" className="text-[14px]" />
                      Stock insuffisant — {details.stock_disponible} disponible(s)
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 bg-surface-container rounded-full px-1.5 py-1 shrink-0">
                  <button
                    type="button"
                    aria-label="Diminuer"
                    className="w-8 h-8 rounded-full hover:bg-surface-container-high flex items-center justify-center"
                    onClick={() => definirQuantite(ligne.produit_id, ligne.quantite - 1)}
                  >
                    <Icon name="remove" className="text-[16px]" />
                  </button>
                  <span className="font-label-md text-label-md w-6 text-center">{ligne.quantite}</span>
                  <button
                    type="button"
                    aria-label="Augmenter"
                    className="w-8 h-8 rounded-full hover:bg-surface-container-high flex items-center justify-center"
                    onClick={() => definirQuantite(ligne.produit_id, ligne.quantite + 1)}
                  >
                    <Icon name="add" className="text-[16px]" />
                  </button>
                </div>
                <span className="font-label-md text-label-md text-on-surface w-32 text-right shrink-0">
                  {formatMontant(details?.sous_total ?? (ligne.apercu?.prix ?? 0) * ligne.quantite)}
                </span>
                <BoutonIcone
                  icone="delete"
                  libelle="Retirer du panier"
                  className="hover:bg-error-container hover:text-error"
                  onClick={() => retirer(ligne.produit_id)}
                />
              </div>
            )
          })}
        </div>

        <div className="bg-surface-container rounded-2xl p-6 shadow-sm flex flex-col gap-5">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Récapitulatif</h2>

          <div className="flex flex-col gap-3 font-body-md text-body-md">
            <div className="flex justify-between text-on-surface-variant">
              <span>Sous-total</span>
              <span className="text-on-surface">{formatMontant(estimation?.sous_total ?? sousTotal)}</span>
            </div>
            <div className="flex justify-between text-on-surface-variant">
              <span>Frais de livraison</span>
              <span className="text-on-surface">{estimation ? formatMontant(estimation.frais_livraison) : '—'}</span>
            </div>
            <div className="h-px bg-outline-variant/40"></div>
            <div className="flex justify-between items-center">
              <span className="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">Total</span>
              <span className="font-headline-sm text-headline-sm text-on-surface">
                {estimation ? formatMontant(estimation.montant_total) : formatMontant(sousTotal)}
              </span>
            </div>
            {estimation?.date_livraison_estimee && (
              <p className="font-label-sm text-label-sm text-on-surface-variant">
                Livraison estimée le {formatDate(estimation.date_livraison_estimee)} ({estimation.delai_livraison_jours} jours)
              </p>
            )}
            {mutationEstimation.chargement && (
              <p className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1">
                <Icon name="progress_activity" className="text-[14px] animate-spin" />
                Chiffrage en cours…
              </p>
            )}
          </div>

          {!estConnecte && (
            <div className="rounded-xl bg-secondary-container/40 border border-secondary/20 p-4 flex flex-col gap-3">
              <p className="font-body-md text-body-md text-on-surface-variant">
                Connectez-vous avec un compte client pour confirmer votre commande.
              </p>
              <Bouton onClick={() => navigate('/connexion?suite=/panier')} icone="login">
                Se connecter
              </Bouton>
            </div>
          )}

          {estConnecte && !estClient && (
            <div className="rounded-xl bg-error-container/40 border border-error/20 p-4">
              <p className="font-body-md text-body-md text-on-error-container">
                Seuls les comptes <strong>client</strong> peuvent passer commande (règle de l'API).
              </p>
            </div>
          )}

          {estClient && (
            <>
              <ChampTexte
                id="adresse_livraison"
                label="Adresse de livraison"
                requis
                value={adresse}
                onChange={(evenement) => setAdresse(evenement.target.value)}
                erreur={mutationCommande.erreur?.messagePour?.('adresse_livraison')}
                aide={utilisateur?.adresse_livraison ? 'Pré-remplie depuis votre profil.' : undefined}
              />
              {mutationCommande.erreur && !mutationCommande.erreur.estValidation && (
                <BandeauErreur erreur={mutationCommande.erreur} />
              )}
              {erreurStock && mutationCommande.erreur?.contexte && (
                <p className="font-label-sm text-label-sm text-on-surface-variant">
                  Produit #{mutationCommande.erreur.contexte.produit_id} — {mutationCommande.erreur.contexte.stock_disponible}{' '}
                  disponible(s) pour {mutationCommande.erreur.contexte.quantite_demandee} demandé(s).
                </p>
              )}
              <Bouton
                onClick={confirmer}
                enCours={mutationCommande.chargement}
                disabled={estimation ? !estimation.panier_valide : false}
                iconeApres="arrow_forward"
                className="w-full"
              >
                Confirmer la commande
              </Bouton>
              {estimation && !estimation.panier_valide && (
                <p className="font-label-sm text-label-sm text-error text-center">
                  Ajustez les quantités signalées avant de confirmer.
                </p>
              )}
            </>
          )}

          <button
            type="button"
            onClick={vider}
            className="font-label-md text-label-md text-on-surface-variant hover:text-error transition-colors self-center"
          >
            Vider le panier
          </button>
        </div>
      </div>
    </div>
  )
}
