<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Boutique;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;

class BoutiqueFactory extends Factory
{
    protected $model = Boutique::class;

    public function definition(): array
    {
        return [
            'nom_boutique' => 'Atelier '.fake('fr_FR')->lastName(),
            'description' => fake('fr_FR')->paragraph(),
            'date_creation' => now(),
            'vendeur_id' => Utilisateur::factory()->vendeur(),
        ];
    }
}
