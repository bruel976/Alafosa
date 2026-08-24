<?php

declare(strict_types=1);

namespace Tests\Unit\Services;

use App\Exceptions\BoutiqueIntrouvableException;
use App\Models\Boutique;
use App\Models\Produit;
use App\Models\Utilisateur;
use App\Services\BoutiqueService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class BoutiqueServiceTest extends TestCase
{
    use RefreshDatabase;

    private BoutiqueService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->service = new BoutiqueService;
    }

    #[Test]
    public function pour_affichage_public_charge_le_vendeur_et_compte_les_produits(): void
    {
        $vendeur = Utilisateur::factory()->vendeur()->create();
        $boutique = Boutique::factory()->create(['vendeur_id' => $vendeur->id]);
        Produit::factory()->count(4)->create(['boutique_id' => $boutique->id]);

        $resultat = $this->service->pourAffichagePublic($boutique);

        $this->assertTrue($resultat->relationLoaded('vendeur'));
        $this->assertSame($vendeur->id, $resultat->vendeur->id);
        $this->assertSame(4, $resultat->produits_count);
        $this->assertFalse($resultat->relationLoaded('produits'));
    }

    #[Test]
    public function produits_de_la_boutique_ne_retourne_que_les_siens_pagines_et_triees_par_date_ajout(): void
    {
        $boutique = Boutique::factory()->create();
        $autreBoutique = Boutique::factory()->create();

        $ancien = Produit::factory()->create(['boutique_id' => $boutique->id, 'date_ajout' => now()->subDays(2)]);
        $recent = Produit::factory()->create(['boutique_id' => $boutique->id, 'date_ajout' => now()]);
        Produit::factory()->create(['boutique_id' => $autreBoutique->id]);

        $resultat = $this->service->produitsDeLaBoutique($boutique, 20);

        $this->assertSame(2, $resultat->total());
        $this->assertSame($recent->id, $resultat->items()[0]->id);
        $this->assertSame($ancien->id, $resultat->items()[1]->id);

        foreach ($resultat->items() as $produit) {
            $this->assertTrue($produit->relationLoaded('categorie'));
        }
    }

    #[Test]
    public function trouver_boutique_du_vendeur_retourne_sa_boutique(): void
    {
        $vendeur = Utilisateur::factory()->vendeur()->create();
        $boutique = Boutique::factory()->create(['vendeur_id' => $vendeur->id]);

        $resultat = $this->service->trouverBoutiqueDuVendeur($vendeur);

        $this->assertSame($boutique->id, $resultat->id);
    }

    #[Test]
    public function trouver_boutique_du_vendeur_leve_une_exception_si_absente(): void
    {
        $vendeur = Utilisateur::factory()->vendeur()->create();

        $this->expectException(BoutiqueIntrouvableException::class);

        $this->service->trouverBoutiqueDuVendeur($vendeur);
    }

    #[Test]
    public function mettre_a_jour_applique_uniquement_les_champs_fournis(): void
    {
        $boutique = Boutique::factory()->create([
            'nom_boutique' => 'Ancien nom',
            'description' => 'Ancienne description',
        ]);

        $misAJour = $this->service->mettreAJour($boutique, ['nom_boutique' => 'Nouveau nom']);

        $this->assertSame('Nouveau nom', $misAJour->nom_boutique);
        $this->assertSame('Ancienne description', $misAJour->description);
        $this->assertDatabaseHas('boutiques', ['id' => $boutique->id, 'nom_boutique' => 'Nouveau nom']);
    }
}
