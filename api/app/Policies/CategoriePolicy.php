<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Categorie;
use App\Models\Utilisateur;

class CategoriePolicy
{
    public function create(Utilisateur $utilisateur): bool
    {
        return $utilisateur->isAdministrateur();
    }

    public function update(Utilisateur $utilisateur, Categorie $categorie): bool
    {
        return $utilisateur->isAdministrateur();
    }

    public function delete(Utilisateur $utilisateur, Categorie $categorie): bool
    {
        return $utilisateur->isAdministrateur();
    }
}
