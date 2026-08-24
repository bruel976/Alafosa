<?php

declare(strict_types=1);

namespace Tests\Feature\Boutique;

use App\Models\Produit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class BoutiquePubliqueTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function elle_retourne_le_detail_avec_le_vendeur_et_le_compte_de_produits(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique(['nom_boutique' => 'Atelier Vanille']);
        Produit::factory()->count(3)->create(['boutique_id' => $boutique->id]);

        $reponse = $this->getJson("/api/boutiques/{$boutique->id}");

        $reponse->assertOk()
            ->assertJsonPath('data.id', $boutique->id)
            ->assertJsonPath('data.nom_boutique', 'Atelier Vanille')
            ->assertJsonPath('data.vendeur.id', $vendeur->id)
            ->assertJsonPath('data.vendeur.nom', $vendeur->nom)
            ->assertJsonPath('data.produits_count', 3);

        $this->assertArrayNotHasKey('produits', $reponse->json('data'));
    }

    #[Test]
    public function les_produits_sont_pagines(): void
    {
        [, $boutique] = $this->vendeurAvecBoutique();
        Produit::factory()->count(25)->create(['boutique_id' => $boutique->id]);

        $reponse = $this->getJson("/api/boutiques/{$boutique->id}?per_page=10");

        $reponse->assertOk()
            ->assertJsonCount(10, 'produits.data')
            ->assertJsonPath('produits.meta.per_page', 10)
            ->assertJsonPath('produits.meta.total', 25)
            ->assertJsonStructure(['produits' => ['links', 'meta']]);
    }

    #[Test]
    public function un_per_page_superieur_a_cent_est_refuse(): void
    {
        [, $boutique] = $this->vendeurAvecBoutique();

        $reponse = $this->getJson("/api/boutiques/{$boutique->id}?per_page=101");

        $reponse->assertUnprocessable()->assertJsonValidationErrors('per_page');
    }

    #[Test]
    public function une_boutique_inexistante_renvoie_404(): void
    {
        $reponse = $this->getJson('/api/boutiques/999999');

        $reponse->assertNotFound();
    }

    #[Test]
    public function elle_est_accessible_sans_authentification(): void
    {
        [, $boutique] = $this->vendeurAvecBoutique();

        $reponse = $this->getJson("/api/boutiques/{$boutique->id}");

        $reponse->assertOk();
    }

    #[Test]
    public function le_nombre_de_requetes_reste_stable_quand_on_ajoute_des_produits(): void
    {
        [, $petiteBoutique] = $this->vendeurAvecBoutique();
        Produit::factory()->count(3)->create(['boutique_id' => $petiteBoutique->id]);

        DB::enableQueryLog();
        $this->getJson("/api/boutiques/{$petiteBoutique->id}")->assertOk();
        $requetesPetiteBoutique = count(DB::getQueryLog());
        DB::flushQueryLog();

        [, $grosseBoutique] = $this->vendeurAvecBoutique();
        Produit::factory()->count(20)->create(['boutique_id' => $grosseBoutique->id]);

        DB::flushQueryLog();
        $this->getJson("/api/boutiques/{$grosseBoutique->id}")->assertOk();
        $requetesGrosseBoutique = count(DB::getQueryLog());
        DB::disableQueryLog();

        $this->assertSame($requetesPetiteBoutique, $requetesGrosseBoutique);
        $this->assertLessThanOrEqual(6, $requetesGrosseBoutique);
    }
}
