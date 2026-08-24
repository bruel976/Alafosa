<?php

declare(strict_types=1);

namespace App\Services;

use App\Exceptions\BoutiqueIntrouvableException;
use App\Models\Boutique;
use App\Models\Produit;
use App\Models\Utilisateur;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Log;

class BoutiqueService
{
    private const PRODUITS_PAR_PAGE_DEFAUT = 20;

    public function pourAffichagePublic(Boutique $boutique): Boutique
    {
        return $boutique->loadMissing('vendeur')->loadCount('produits');
    }

    public function produitsDeLaBoutique(Boutique $boutique, int $perPage = self::PRODUITS_PAR_PAGE_DEFAUT): LengthAwarePaginator
    {
        return Produit::query()
            ->where('boutique_id', $boutique->id)
            ->with('categorie')
            ->orderByDesc('date_ajout')
            ->paginate($perPage);
    }

    public function trouverBoutiqueDuVendeur(Utilisateur $vendeur): Boutique
    {
        $boutique = $vendeur->boutique;

        if ($boutique === null) {
            throw new BoutiqueIntrouvableException;
        }

        return $boutique;
    }

    public function mettreAJour(Boutique $boutique, array $donnees): Boutique
    {
        $boutique->fill($donnees);
        $boutique->save();

        Log::info('Boutique mise à jour', [
            'boutique_id' => $boutique->id,
        ]);

        return $boutique;
    }
}
