<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\Role;
use App\Models\Boutique;
use App\Models\Utilisateur;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UtilisateurSeeder extends Seeder
{
    public function run(): void
    {
        $motDePasse = Hash::make((string) env('SEED_PASSWORD', 'password'));

        Utilisateur::query()->updateOrCreate(
            ['email' => 'admin@artisanmada.mg'],
            [
                'nom' => 'Rakoto',
                'prenom' => 'Aline',
                'mot_de_passe' => $motDePasse,
                'role' => Role::Administrateur,
                'date_inscription' => now(),
            ],
        );

        Utilisateur::query()->updateOrCreate(
            ['email' => 'client@artisanmada.mg'],
            [
                'nom' => 'Durand',
                'prenom' => 'Camille',
                'mot_de_passe' => $motDePasse,
                'role' => Role::Client,
                'adresse_livraison' => '12 rue des Lilas, 33000 Bordeaux',
                'date_inscription' => now(),
            ],
        );

        $vendeurs = [
            'vendeur@artisanmada.mg' => ['Randria', 'Soa', 'Atelier Soa — vannerie de Manakara'],
            'vendeur2@artisanmada.mg' => ['Rasoa', 'Naina', 'Broderies de Nosy Be'],
        ];

        foreach ($vendeurs as $email => [$nom, $prenom, $nomBoutique]) {
            $vendeur = Utilisateur::query()->updateOrCreate(
                ['email' => $email],
                [
                    'nom' => $nom,
                    'prenom' => $prenom,
                    'mot_de_passe' => $motDePasse,
                    'role' => Role::Vendeur,
                    'date_inscription' => now(),
                ],
            );

            Boutique::query()->updateOrCreate(
                ['vendeur_id' => $vendeur->id],
                [
                    'nom_boutique' => $nomBoutique,
                    'description' => 'Coopérative d\'artisans malgaches.',
                    'date_creation' => now(),
                ],
            );
        }
    }
}
