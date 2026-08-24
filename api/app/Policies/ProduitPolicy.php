<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Produit;
use App\Models\Utilisateur;

class ProduitPolicy
{
    public function update(Utilisateur $utilisateur, Produit $produit): bool
    {
        return $utilisateur->boutique?->id === $produit->boutique_id;
    }

    public function delete(Utilisateur $utilisateur, Produit $produit): bool
    {
        return $this->update($utilisateur, $produit);
    }
}
