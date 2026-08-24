<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Utilisateur;

class UtilisateurPolicy
{
    public function update(Utilisateur $acteur, Utilisateur $cible): bool
    {
        return $acteur->isAdministrateur();
    }
}
