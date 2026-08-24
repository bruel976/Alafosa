<?php

declare(strict_types=1);

namespace Tests;

use App\Models\Boutique;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Laravel\Sanctum\Sanctum;

abstract class TestCase extends BaseTestCase
{
    protected const MOT_DE_PASSE = 'password';

    protected function setUp(): void
    {
        parent::setUp();

        $this->app->setLocale('fr');

        $this->withHeader('Accept-Language', 'fr');
    }

    protected function client(array $attributs = []): Utilisateur
    {
        return Utilisateur::factory()->client()->create($attributs);
    }

    protected function vendeur(array $attributs = []): Utilisateur
    {
        return Utilisateur::factory()->vendeur()->create($attributs);
    }

    protected function administrateur(array $attributs = []): Utilisateur
    {
        return Utilisateur::factory()->administrateur()->create($attributs);
    }

    protected function vendeurAvecBoutique(array $attributs = []): array
    {
        $vendeur = $this->vendeur();
        $boutique = Boutique::factory()->create(['vendeur_id' => $vendeur->id] + $attributs);

        return [$vendeur, $boutique];
    }

    protected function connecte(Utilisateur $utilisateur): Utilisateur
    {
        Sanctum::actingAs($utilisateur);

        return $utilisateur;
    }
}
