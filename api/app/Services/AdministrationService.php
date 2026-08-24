<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\Role;
use App\Exceptions\ActionSurSoiMemeException;
use App\Models\Utilisateur;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Log;

class AdministrationService
{
    public function lister(array $filtres): LengthAwarePaginator
    {
        $requete = Utilisateur::query()->with('boutique');

        if ($filtres['role'] !== null) {
            $requete->where('role', $filtres['role']);
        }

        if ($filtres['actif'] !== null) {
            $requete->where('actif', $filtres['actif']);
        }

        if ($filtres['q'] !== null) {
            $motCle = $filtres['q'];
            $requete->where(function ($sousRequete) use ($motCle): void {
                $sousRequete->where('nom', 'like', "%{$motCle}%")
                    ->orWhere('prenom', 'like', "%{$motCle}%")
                    ->orWhere('email', 'like', "%{$motCle}%");
            });
        }

        if ($filtres['tri'] === 'nom') {
            $requete->orderBy('nom');
        } else {
            $requete->orderByDesc('date_inscription');
        }

        return $requete->paginate($filtres['per_page'])->withQueryString();
    }

    public function mettreAJour(Utilisateur $cible, array $donnees, Utilisateur $acteur): Utilisateur
    {
        if ($acteur->id === $cible->id) {
            throw new ActionSurSoiMemeException;
        }

        $ancienRole = $cible->role;
        $ancienActif = $cible->actif;

        if (array_key_exists('role', $donnees)) {
            $cible->role = Role::from($donnees['role']);
        }

        if (array_key_exists('actif', $donnees)) {
            $cible->actif = (bool) $donnees['actif'];
        }

        $cible->save();

        if ($ancienActif === true && $cible->actif === false) {
            $cible->tokens()->delete();
        }

        Log::info('Utilisateur modifié par un administrateur', [
            'acteur_id' => $acteur->id,
            'cible_id' => $cible->id,
            'ancien_role' => $ancienRole->value,
            'nouveau_role' => $cible->role->value,
            'ancien_actif' => $ancienActif,
            'nouvel_actif' => $cible->actif,
        ]);

        return $cible->loadMissing('boutique');
    }
}
