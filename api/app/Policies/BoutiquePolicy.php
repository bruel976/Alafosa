<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Boutique;
use App\Models\Utilisateur;

class BoutiquePolicy
{
    public function update(Utilisateur $utilisateur, Boutique $boutique): bool
    {
        return $boutique->vendeur_id === $utilisateur->id;
    }
}
