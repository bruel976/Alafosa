<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\Role;
use App\Exceptions\CompteDesactiveException;
use App\Models\Boutique;
use App\Models\Utilisateur;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AuthService
{
    public function inscrire(array $donnees): array
    {
        return DB::transaction(function () use ($donnees): array {
            $role = Role::from($donnees['role']);

            $utilisateur = Utilisateur::create([
                'nom' => $donnees['nom'],
                'prenom' => $donnees['prenom'],
                'email' => $donnees['email'],
                'mot_de_passe' => $donnees['mot_de_passe'],
                'role' => $role,
                'adresse_livraison' => $role === Role::Client ? ($donnees['adresse_livraison'] ?? null) : null,
                'actif' => true,
                'date_inscription' => now(),
            ]);

            if ($role === Role::Vendeur) {
                Boutique::create([
                    'nom_boutique' => $donnees['nom_boutique'],
                    'description' => $donnees['description_boutique'] ?? null,
                    'date_creation' => now(),
                    'vendeur_id' => $utilisateur->id,
                ]);
            }

            $utilisateur->loadMissing('boutique');

            Log::info('Nouvelle inscription', [
                'utilisateur_id' => $utilisateur->id,
                'role' => $role->value,
            ]);

            return [
                'utilisateur' => $utilisateur,
                'token' => $utilisateur->createToken('api')->plainTextToken,
            ];
        });
    }

    public function connecter(array $identifiants): array
    {
        $utilisateur = Utilisateur::where('email', $identifiants['email'])->first();

        if ($utilisateur === null || ! Hash::check($identifiants['mot_de_passe'], $utilisateur->mot_de_passe)) {
            Log::warning('Échec de connexion : identifiants invalides', [
                'email_hash' => hash('sha256', mb_strtolower((string) $identifiants['email'])),
            ]);

            throw ValidationException::withMessages([
                'email' => [__('messages.identifiants_invalides')],
            ]);
        }

        if (! $utilisateur->actif) {
            Log::warning('Échec de connexion : compte désactivé', [
                'utilisateur_id' => $utilisateur->id,
            ]);

            throw new CompteDesactiveException;
        }

        $utilisateur->loadMissing('boutique');

        Log::info('Connexion réussie', [
            'utilisateur_id' => $utilisateur->id,
        ]);

        return [
            'utilisateur' => $utilisateur,
            'token' => $utilisateur->createToken('api')->plainTextToken,
        ];
    }

    public function deconnecter(Utilisateur $utilisateur): void
    {
        $token = $utilisateur->currentAccessToken();

        if ($token !== null) {
            $token->delete();
        }

        Log::info('Déconnexion', [
            'utilisateur_id' => $utilisateur->id,
        ]);
    }

    public function utilisateurConnecte(Utilisateur $utilisateur): Utilisateur
    {
        return $utilisateur->loadMissing('boutique');
    }
}
