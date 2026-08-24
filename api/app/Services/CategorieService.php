<?php

declare(strict_types=1);

namespace App\Services;

use App\Exceptions\CategorieUtiliseeException;
use App\Models\Categorie;
use Illuminate\Pagination\LengthAwarePaginator;

class CategorieService
{
    private const PER_PAGE_MAX = 100;

    public function index(int $perPage): LengthAwarePaginator
    {
        $perPage = min(max($perPage, 1), self::PER_PAGE_MAX);

        $paginateur = Categorie::query()
            ->withCount('produits')
            ->paginate($perPage);

        return $paginateur;
    }

    public function creer(array $donnees): Categorie
    {
        return Categorie::create([
            'nom' => $donnees['nom'],
            'description' => $donnees['description'] ?? null,
        ]);
    }

    public function mettreAJour(Categorie $categorie, array $donnees): Categorie
    {
        $categorie->fill($donnees);
        $categorie->save();

        return $categorie;
    }

    public function supprimer(Categorie $categorie): void
    {
        if ($categorie->produits()->exists()) {
            throw new CategorieUtiliseeException;
        }

        $categorie->delete();
    }
}
