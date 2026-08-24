<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Commande;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Builder;

class CommandePolicy
{
    public function view(Utilisateur $utilisateur, Commande $commande): bool
    {
        return $utilisateur->isAdministrateur()
            || $this->estProprietaire($utilisateur, $commande)
            || $this->estVendeurConcerne($utilisateur, $commande);
    }

    public function updateStatut(Utilisateur $utilisateur, Commande $commande): bool
    {
        return $this->estVendeurConcerne($utilisateur, $commande);
    }

    private function estProprietaire(Utilisateur $utilisateur, Commande $commande): bool
    {
        return $commande->client_id === $utilisateur->id;
    }

    private function estVendeurConcerne(Utilisateur $utilisateur, Commande $commande): bool
    {
        if (! $utilisateur->isVendeur()) {
            return false;
        }

        return $commande->lignes()
            ->whereHas('produit.boutique', function (Builder $requete) use ($utilisateur): void {
                $requete->where('vendeur_id', $utilisateur->id);
            })
            ->exists();
    }
}
