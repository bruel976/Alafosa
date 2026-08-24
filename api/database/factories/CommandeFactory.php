<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\StatutCommande;
use App\Models\Commande;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;

class CommandeFactory extends Factory
{
    protected $model = Commande::class;

    public function definition(): array
    {
        return [
            'date_commande' => now(),
            'statut' => StatutCommande::EnAttente,
            'adresse_livraison' => fake('fr_FR')->streetAddress().', Antananarivo',
            'montant_total' => fake()->randomFloat(2, 10000, 900000),
            'frais_livraison' => 0,
            'client_id' => Utilisateur::factory()->client(),
        ];
    }

    public function withStatut(StatutCommande $statut): static
    {
        return $this->state(fn (): array => ['statut' => $statut]);
    }
}
