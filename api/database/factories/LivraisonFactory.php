<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\StatutLivraison;
use App\Models\Commande;
use App\Models\Livraison;
use Illuminate\Database\Eloquent\Factories\Factory;

class LivraisonFactory extends Factory
{
    protected $model = Livraison::class;

    public function definition(): array
    {
        return [
            'transporteur' => fake()->randomElement(['DHL', 'Colissimo', 'Paositra Malagasy']),
            'date_envoi' => null,
            'date_livraison_estimee' => now()->addDays(10)->toDateString(),
            'statut_livraison' => StatutLivraison::EnPreparation,
            'commande_id' => Commande::factory(),
        ];
    }
}
