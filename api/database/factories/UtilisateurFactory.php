<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\Role;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

class UtilisateurFactory extends Factory
{
    protected $model = Utilisateur::class;

    protected static ?string $motDePasse = null;

    public function definition(): array
    {
        return [
            'nom' => fake('fr_FR')->lastName(),
            'prenom' => fake('fr_FR')->firstName(),
            'email' => fake()->unique()->safeEmail(),
            'mot_de_passe' => static::$motDePasse ??= Hash::make('password'),
            'role' => Role::Client,
            'adresse_livraison' => fake('fr_FR')->streetAddress().', Antananarivo',
            'actif' => true,
            'date_inscription' => now(),
        ];
    }

    public function client(): static
    {
        return $this->state(fn (): array => ['role' => Role::Client]);
    }

    public function vendeur(): static
    {
        return $this->state(fn (): array => [
            'role' => Role::Vendeur,
            'adresse_livraison' => null,
        ]);
    }

    public function administrateur(): static
    {
        return $this->state(fn (): array => [
            'role' => Role::Administrateur,
            'adresse_livraison' => null,
        ]);
    }

    public function inactif(): static
    {
        return $this->state(fn (): array => ['actif' => false]);
    }
}
