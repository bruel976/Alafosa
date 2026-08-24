<?php

declare(strict_types=1);

namespace Tests\Feature\Commande;

use App\Models\Produit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class EstimationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'livraison.frais_fixe' => 15000,
            'livraison.delai_jours' => 10,
        ]);
    }

    #[Test]
    public function estimation_calcule_le_sous_total_les_frais_et_le_total(): void
    {
        Carbon::setTestNow('2026-08-23 10:00:00');

        $vannerie = Produit::factory()->auPrix(25000)->avecStock(8)->create();
        $epices = Produit::factory()->auPrix(7500)->avecStock(3)->create();

        $this->connecte($this->client());

        $reponse = $this->postJson('/api/commandes/estimation', [
            'lignes' => [
                ['produit_id' => $vannerie->id, 'quantite' => 2],
                ['produit_id' => $epices->id, 'quantite' => 1],
            ],
        ]);

        $reponse->assertOk()
            ->assertJsonCount(2, 'lignes')
            ->assertJsonPath('devise', 'MGA')
            ->assertJsonPath('delai_livraison_jours', 10)
            ->assertJsonPath('date_livraison_estimee', '2026-09-02')
            ->assertJsonPath('panier_valide', true)
            ->assertJsonPath('lignes.0.produit_id', $vannerie->id)
            ->assertJsonPath('lignes.0.nom', $vannerie->nom)
            ->assertJsonPath('lignes.0.quantite', 2)
            ->assertJsonPath('lignes.0.stock_disponible', 8)
            ->assertJsonPath('lignes.0.stock_suffisant', true);

        $this->assertEqualsWithDelta(50000.0, (float) $reponse->json('lignes.0.sous_total'), 0.01);
        $this->assertEqualsWithDelta(57500.0, (float) $reponse->json('sous_total'), 0.01);
        $this->assertEqualsWithDelta(15000.0, (float) $reponse->json('frais_livraison'), 0.01);
        $this->assertEqualsWithDelta(72500.0, (float) $reponse->json('montant_total'), 0.01);
    }

    #[Test]
    public function estimation_ne_persiste_rien(): void
    {
        $produit = Produit::factory()->auPrix(25000)->avecStock(8)->create();

        $this->connecte($this->client());

        $this->postJson('/api/commandes/estimation', [
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 2]],
        ])->assertOk();

        $this->assertDatabaseCount('commandes', 0);
        $this->assertDatabaseCount('ligne_commandes', 0);
        $this->assertDatabaseCount('livraisons', 0);
        $this->assertSame(8, $produit->refresh()->stock);
    }

    #[Test]
    public function estimation_utilise_le_prix_en_base_et_ignore_celui_de_la_requete(): void
    {
        $produit = Produit::factory()->auPrix(120000)->avecStock(5)->create();

        $this->connecte($this->client());

        $reponse = $this->postJson('/api/commandes/estimation', [
            'lignes' => [[
                'produit_id' => $produit->id,
                'quantite' => 2,
                'prix' => 1,
                'prix_unitaire' => 1,
                'sous_total' => 2,
            ]],
        ]);

        $reponse->assertOk();

        $this->assertEqualsWithDelta(120000.0, (float) $reponse->json('lignes.0.prix_unitaire'), 0.01);
        $this->assertEqualsWithDelta(240000.0, (float) $reponse->json('sous_total'), 0.01);
        $this->assertEqualsWithDelta(255000.0, (float) $reponse->json('montant_total'), 0.01);
    }

    #[Test]
    public function estimation_signale_un_stock_insuffisant_sans_echouer(): void
    {
        $disponible = Produit::factory()->auPrix(10000)->avecStock(10)->create();
        $presqueEpuise = Produit::factory()->auPrix(5000)->avecStock(1)->create();

        $this->connecte($this->client());

        $reponse = $this->postJson('/api/commandes/estimation', [
            'lignes' => [
                ['produit_id' => $disponible->id, 'quantite' => 2],
                ['produit_id' => $presqueEpuise->id, 'quantite' => 4],
            ],
        ]);

        $reponse->assertOk()
            ->assertJsonPath('lignes.0.stock_suffisant', true)
            ->assertJsonPath('lignes.1.stock_suffisant', false)
            ->assertJsonPath('lignes.1.stock_disponible', 1)
            ->assertJsonPath('panier_valide', false);

        $this->assertEqualsWithDelta(40000.0, (float) $reponse->json('sous_total'), 0.01);
    }

    #[Test]
    public function estimation_refuse_un_produit_inexistant(): void
    {
        $this->connecte($this->client());

        $this->postJson('/api/commandes/estimation', [
            'lignes' => [['produit_id' => 99999, 'quantite' => 1]],
        ])->assertStatus(422)->assertJsonValidationErrors('lignes.0.produit_id');
    }

    #[Test]
    public function estimation_refuse_un_panier_vide(): void
    {
        $this->connecte($this->client());

        $this->postJson('/api/commandes/estimation', ['lignes' => []])
            ->assertStatus(422)
            ->assertJsonValidationErrors('lignes');
    }

    #[Test]
    public function estimation_refuse_une_quantite_invalide(): void
    {
        $produit = Produit::factory()->create();

        $this->connecte($this->client());

        $this->postJson('/api/commandes/estimation', [
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 0]],
        ])->assertStatus(422)->assertJsonValidationErrors('lignes.0.quantite');
    }

    #[Test]
    public function estimation_refuse_deux_fois_le_meme_produit(): void
    {
        $produit = Produit::factory()->avecStock(10)->create();

        $this->connecte($this->client());

        $this->postJson('/api/commandes/estimation', [
            'lignes' => [
                ['produit_id' => $produit->id, 'quantite' => 1],
                ['produit_id' => $produit->id, 'quantite' => 2],
            ],
        ])->assertStatus(422)->assertJsonValidationErrors('lignes.0.produit_id');
    }

    #[Test]
    public function estimation_est_interdite_a_un_vendeur(): void
    {
        $produit = Produit::factory()->avecStock(10)->create();

        [$vendeur] = $this->vendeurAvecBoutique();
        $this->connecte($vendeur);

        $this->postJson('/api/commandes/estimation', [
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 1]],
        ])->assertForbidden();
    }

    #[Test]
    public function estimation_exige_une_authentification(): void
    {
        $produit = Produit::factory()->avecStock(10)->create();

        $this->postJson('/api/commandes/estimation', [
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 1]],
        ])->assertUnauthorized();
    }
}
