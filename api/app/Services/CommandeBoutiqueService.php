<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\StatutCommande;
use App\Models\Boutique;
use App\Models\Commande;
use App\Models\LigneCommande;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Query\Builder as QueryBuilder;

class CommandeBoutiqueService
{
    private const PER_PAGE_DEFAUT = 20;

    private const PER_PAGE_MAX = 100;

    public function lister(Boutique $boutique, array $filtres = []): LengthAwarePaginator
    {
        $requete = Commande::query()
            ->whereHas('lignes.produit', fn (Builder $produit): Builder => $produit->where('boutique_id', $boutique->id))
            ->when(
                $filtres['statut'] ?? null,
                fn (Builder $query, StatutCommande $statut): Builder => $query->where('statut', $statut->value),
            )
            ->when(
                $filtres['q'] ?? null,
                fn (Builder $query, string $recherche): Builder => $this->appliquerRecherche($query, $recherche),
            )
            ->with($this->relationsScopees($boutique));

        $this->appliquerTri($requete, $filtres['tri'] ?? 'recent', $boutique);

        $paginateur = $requete
            ->paginate($this->normaliserPerPage($filtres['per_page'] ?? null))
            ->withQueryString();

        return $paginateur;
    }

    public function chargerDetail(Boutique $boutique, Commande $commande): Commande
    {
        return $commande->load($this->relationsScopees($boutique));
    }

    private function relationsScopees(Boutique $boutique): array
    {
        return [
            'lignes' => fn (HasMany $lignes) => $lignes
                ->whereHas('produit', fn (Builder $produit): Builder => $produit->where('boutique_id', $boutique->id))
                ->with('produit.categorie')
                ->orderBy('id'),
            'client',
            'livraison',
        ];
    }

    private function appliquerRecherche(Builder $requete, string $recherche): Builder
    {
        if ($recherche === '') {
            return $requete;
        }

        if (ctype_digit($recherche)) {
            return $requete->where('id', (int) $recherche);
        }

        return $requete->whereHas('client', function (Builder $client) use ($recherche): void {
            $client->where(function (Builder $sousRequete) use ($recherche): void {
                $sousRequete->whereLike('nom', "%{$recherche}%")
                    ->orWhereLike('prenom', "%{$recherche}%");
            });
        });
    }

    private function appliquerTri(Builder $requete, ?string $tri, Boutique $boutique): void
    {
        match ($tri) {
            'ancien' => $requete->orderBy('date_commande')->orderBy('id'),
            'montant_desc' => $requete
                ->orderByDesc($this->montantDeLaBoutique($boutique))
                ->orderByDesc('id'),
            default => $requete->orderByDesc('date_commande')->orderByDesc('id'),
        };
    }

    private function montantDeLaBoutique(Boutique $boutique): QueryBuilder
    {
        return LigneCommande::query()
            ->join('produits', 'produits.id', '=', 'ligne_commandes.produit_id')
            ->whereColumn('ligne_commandes.commande_id', 'commandes.id')
            ->where('produits.boutique_id', $boutique->id)
            ->selectRaw('coalesce(sum(ligne_commandes.quantite * ligne_commandes.prix_unitaire), 0)')
            ->toBase();
    }

    private function normaliserPerPage(?int $perPage): int
    {
        if ($perPage === null || $perPage < 1) {
            return self::PER_PAGE_DEFAUT;
        }

        return min($perPage, self::PER_PAGE_MAX);
    }
}
