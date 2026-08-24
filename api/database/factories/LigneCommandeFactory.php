<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Commande;
use App\Models\LigneCommande;
use App\Models\Produit;
use Illuminate\Database\Eloquent\Factories\Factory;

class LigneCommandeFactory extends Factory
{
    protected $model = LigneCommande::class;

    public function definition(): array
    {
        return [
            'quantite' => fake()->numberBetween(1, 5),
            'prix_unitaire' => fake()->randomFloat(2, 5000, 500000),
            'commande_id' => Commande::factory(),
            'produit_id' => Produit::factory(),
        ];
    }
}
