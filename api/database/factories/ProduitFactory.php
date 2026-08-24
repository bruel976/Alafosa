<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Boutique;
use App\Models\Categorie;
use App\Models\Produit;
use Illuminate\Database\Eloquent\Factories\Factory;

class ProduitFactory extends Factory
{
    protected $model = Produit::class;

    public function definition(): array
    {
        return [
            'nom' => ucfirst(fake('fr_FR')->words(3, true)),
            'description' => fake('fr_FR')->paragraph(),
            'prix' => fake()->randomFloat(2, 5000, 500000),
            'stock' => fake()->numberBetween(1, 100),
            'photos' => ['produits/'.fake()->uuid().'.jpg'],
            'date_ajout' => now(),
            'boutique_id' => Boutique::factory(),
            'categorie_id' => Categorie::factory(),
        ];
    }

    public function epuise(): static
    {
        return $this->state(fn (): array => ['stock' => 0]);
    }

    public function avecStock(int $stock): static
    {
        return $this->state(fn (): array => ['stock' => $stock]);
    }

    public function auPrix(float $prix): static
    {
        return $this->state(fn (): array => ['prix' => $prix]);
    }
}
