<?php

declare(strict_types=1);

namespace App\Services;

use App\Exceptions\BoutiqueIntrouvableException;
use App\Models\Produit;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;

class ProduitService
{
    public function index(array $filtres): LengthAwarePaginator
    {
        $requete = Produit::query()
            ->when(
                $filtres['q'] ?? null,
                function (Builder $query, string $q): void {
                    $query->where(function (Builder $sousRequete) use ($q): void {
                        $sousRequete->whereLike('nom', "%{$q}%")
                            ->orWhereLike('description', "%{$q}%");
                    });
                }
            )
            ->when(
                $filtres['categorie_id'] ?? null,
                fn (Builder $query, int $categorieId): Builder => $query->where('categorie_id', $categorieId)
            )
            ->when(
                $filtres['boutique_id'] ?? null,
                fn (Builder $query, int $boutiqueId): Builder => $query->where('boutique_id', $boutiqueId)
            )
            ->when(
                $filtres['prix_min'] ?? null,
                fn (Builder $query, float $prixMin): Builder => $query->where('prix', '>=', $prixMin)
            )
            ->when(
                $filtres['prix_max'] ?? null,
                fn (Builder $query, float $prixMax): Builder => $query->where('prix', '<=', $prixMax)
            )
            ->with(['categorie', 'boutique']);

        match ($filtres['tri'] ?? 'recent') {
            'prix_asc' => $requete->orderBy('prix'),
            'prix_desc' => $requete->orderByDesc('prix'),
            default => $requete->orderByDesc('date_ajout'),
        };

        $paginateur = $requete->paginate($filtres['per_page'] ?? 20)->withQueryString();

        return $paginateur;
    }

    public function afficher(Produit $produit): Produit
    {
        return $produit->load(['categorie', 'boutique.vendeur']);
    }

    public function creer(Utilisateur $vendeur, array $donnees): Produit
    {
        $boutique = $vendeur->boutique;

        if ($boutique === null) {
            throw new BoutiqueIntrouvableException;
        }

        $produit = Produit::create([
            'nom' => $donnees['nom'],
            'description' => $donnees['description'] ?? null,
            'prix' => $donnees['prix'],
            'stock' => $donnees['stock'],
            'categorie_id' => $donnees['categorie_id'],
            'photos' => $donnees['photos'] ?? [],
            'date_ajout' => now(),
            'boutique_id' => $boutique->id,
        ]);

        return $produit->load(['categorie', 'boutique']);
    }

    public function mettreAJour(Produit $produit, array $donnees): Produit
    {
        $produit->fill($donnees);
        $produit->save();

        return $produit->load(['categorie', 'boutique']);
    }

    public function supprimer(Produit $produit): void
    {
        $produit->delete();
    }
}
