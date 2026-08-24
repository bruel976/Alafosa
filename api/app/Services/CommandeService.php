<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\StatutCommande;
use App\Exceptions\PanierVideException;
use App\Exceptions\ProduitIndisponibleException;
use App\Exceptions\StockInsuffisantException;
use App\Exceptions\TransitionStatutInvalideException;
use App\Models\Commande;
use App\Models\LigneCommande;
use App\Models\Livraison;
use App\Models\Produit;
use App\Models\Utilisateur;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class CommandeService
{
    private const DEVISE = 'MGA';

    private const PER_PAGE_DEFAUT = 20;

    private const PER_PAGE_MAX = 100;

    public function __construct(private readonly LivraisonService $livraisonService) {}

    public function estimer(array $donnees): array
    {
        $lignes = $this->normaliserLignes($donnees['lignes'] ?? []);
        $produits = $this->chargerProduits($lignes);

        $lignesDetaillees = [];
        $sousTotal = 0.0;
        $panierValide = true;

        foreach ($lignes as $ligne) {
            $produit = $this->produitPour($produits, $ligne['produit_id']);

            $prixUnitaire = round((float) $produit->prix, 2);
            $sousTotalLigne = round($prixUnitaire * $ligne['quantite'], 2);
            $stockSuffisant = $produit->stock >= $ligne['quantite'];

            $sousTotal += $sousTotalLigne;
            $panierValide = $panierValide && $stockSuffisant;

            $lignesDetaillees[] = [
                'produit_id' => $produit->id,
                'nom' => $produit->nom,
                'prix_unitaire' => $prixUnitaire,
                'quantite' => $ligne['quantite'],
                'sous_total' => $sousTotalLigne,
                'stock_disponible' => $produit->stock,
                'stock_suffisant' => $stockSuffisant,
            ];
        }

        $sousTotal = round($sousTotal, 2);
        $livraison = $this->livraisonService->resume();

        return [
            'lignes' => $lignesDetaillees,
            'sous_total' => $sousTotal,
            'frais_livraison' => $livraison['frais_livraison'],
            'montant_total' => round($sousTotal + $livraison['frais_livraison'], 2),
            'devise' => self::DEVISE,
            'delai_livraison_jours' => $livraison['delai_livraison_jours'],
            'date_livraison_estimee' => $livraison['date_livraison_estimee'],
            'panier_valide' => $panierValide,
        ];
    }

    public function creer(array $donnees, Utilisateur $client): Commande
    {
        $lignes = $this->normaliserLignes($donnees['lignes'] ?? []);
        $adresse = (string) ($donnees['adresse_livraison'] ?? $client->adresse_livraison);

        return DB::transaction(function () use ($lignes, $adresse, $client): Commande {
            $produits = $this->chargerProduits($lignes, verrouiller: true);

            $this->verifierStock($lignes, $produits);

            $sousTotal = $this->calculerSousTotal($lignes, $produits);
            $frais = $this->livraisonService->fraisLivraison();

            $commande = Commande::create([
                'date_commande' => now(),
                'statut' => StatutCommande::EnAttente,
                'adresse_livraison' => $adresse,
                'montant_total' => round($sousTotal + $frais, 2),
                'frais_livraison' => $frais,
                'client_id' => $client->id,
            ]);

            foreach ($lignes as $ligne) {
                $produit = $this->produitPour($produits, $ligne['produit_id']);

                LigneCommande::create([
                    'quantite' => $ligne['quantite'],
                    'prix_unitaire' => round((float) $produit->prix, 2),
                    'commande_id' => $commande->id,
                    'produit_id' => $produit->id,
                ]);

                $produit->decrement('stock', $ligne['quantite']);
            }

            $this->livraisonService->creerPourCommande($commande);

            Log::info('Commande créée', [
                'commande_id' => $commande->id,
                'client_id' => $client->id,
                'montant_total' => (float) $commande->montant_total,
            ]);

            return $commande->load(['lignes.produit', 'livraison']);
        });
    }

    public function listerPourClient(Utilisateur $client, ?int $perPage = null): LengthAwarePaginator
    {
        return $client->commandes()
            ->withCount('lignes')
            ->with('livraison')
            ->orderByDesc('date_commande')
            ->orderByDesc('id')
            ->paginate($this->normaliserPerPage($perPage));
    }

    public function chargerDetail(Commande $commande): Commande
    {
        return $commande->load(['lignes.produit.boutique', 'lignes.produit.categorie', 'livraison', 'client']);
    }

    public function changerStatut(Commande $commande, StatutCommande $cible, Utilisateur $acteur): Commande
    {
        return DB::transaction(function () use ($commande, $cible, $acteur): Commande {
            $actuel = $commande->statut;

            if (! $actuel->canTransitionTo($cible)) {
                throw new TransitionStatutInvalideException($actuel, $cible);
            }

            $commande->update(['statut' => $cible]);

            $this->appliquerEffetsDeBord($commande, $cible);

            Log::info('Statut de commande modifié', [
                'commande_id' => $commande->id,
                'statut_precedent' => $actuel->value,
                'statut_nouveau' => $cible->value,
                'acteur_id' => $acteur->id,
            ]);

            return $this->chargerDetail($commande->refresh());
        });
    }

    public function calculerSousTotal(array $lignes, Collection $produits): float
    {
        $total = 0.0;

        foreach ($lignes as $ligne) {
            $produit = $this->produitPour($produits, $ligne['produit_id']);
            $total += round((float) $produit->prix, 2) * $ligne['quantite'];
        }

        return round($total, 2);
    }

    public function verifierStock(array $lignes, Collection $produits): void
    {
        foreach ($lignes as $ligne) {
            $produit = $this->produitPour($produits, $ligne['produit_id']);

            if ($produit->stock < $ligne['quantite']) {
                throw new StockInsuffisantException($produit, $ligne['quantite']);
            }
        }
    }

    private function appliquerEffetsDeBord(Commande $commande, StatutCommande $cible): void
    {
        $livraison = $commande->livraison;

        match ($cible) {
            StatutCommande::Expediee => $livraison === null
                ? null
                : $this->livraisonService->marquerExpediee($livraison),
            StatutCommande::Livree => $livraison === null
                ? null
                : $this->livraisonService->marquerLivree($livraison),
            StatutCommande::Annulee => $this->annuler($commande, $livraison),
            default => null,
        };
    }

    private function annuler(Commande $commande, ?Livraison $livraison): void
    {
        $lignes = $commande->lignes()->get();

        $produits = Produit::query()
            ->whereIn('id', $lignes->pluck('produit_id')->all())
            ->lockForUpdate()
            ->get()
            ->keyBy('id');

        foreach ($lignes as $ligne) {
            $produit = $produits->get($ligne->produit_id);

            if ($produit instanceof Produit) {
                $produit->increment('stock', $ligne->quantite);
            }
        }

        if ($livraison !== null) {
            $this->livraisonService->marquerEchec($livraison);
        }
    }

    private function normaliserLignes(mixed $lignes): array
    {
        $normalisees = [];

        foreach (is_array($lignes) ? $lignes : [] as $ligne) {
            if (! is_array($ligne)) {
                continue;
            }

            $produitId = (int) ($ligne['produit_id'] ?? 0);
            $quantite = (int) ($ligne['quantite'] ?? 0);

            if ($produitId <= 0 || $quantite <= 0) {
                continue;
            }

            $normalisees[] = ['produit_id' => $produitId, 'quantite' => $quantite];
        }

        if ($normalisees === []) {
            throw new PanierVideException;
        }

        return $normalisees;
    }

    private function chargerProduits(array $lignes, bool $verrouiller = false): Collection
    {
        $requete = Produit::query()->whereIn('id', array_column($lignes, 'produit_id'));

        if ($verrouiller) {
            $requete->lockForUpdate();
        }

        $produits = $requete->get()->keyBy('id');

        return $produits;
    }

    private function produitPour(Collection $produits, int $produitId): Produit
    {
        $produit = $produits->get($produitId);

        if (! $produit instanceof Produit) {
            throw new ProduitIndisponibleException($produitId);
        }

        return $produit;
    }

    private function normaliserPerPage(?int $perPage): int
    {
        if ($perPage === null || $perPage < 1) {
            return self::PER_PAGE_DEFAUT;
        }

        return min($perPage, self::PER_PAGE_MAX);
    }
}
