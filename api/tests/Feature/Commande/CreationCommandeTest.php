<?php

declare(strict_types=1);

namespace Tests\Feature\Commande;

use App\Enums\StatutCommande;
use App\Enums\StatutLivraison;
use App\Models\Commande;
use App\Models\Produit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class CreationCommandeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'livraison.frais_fixe' => 15000,
            'livraison.delai_jours' => 10,
            'livraison.transporteur_defaut' => 'Paositra Malagasy',
        ]);
    }

    #[Test]
    public function un_client_passe_commande_avec_du_stock_disponible(): void
    {
        Carbon::setTestNow('2026-08-23 10:00:00');

        $vannerie = Produit::factory()->auPrix(25000)->avecStock(8)->create();
        $epices = Produit::factory()->auPrix(7500)->avecStock(3)->create();

        $client = $this->connecte($this->client());

        $reponse = $this->postJson('/api/commandes', [
            'lignes' => [
                ['produit_id' => $vannerie->id, 'quantite' => 2],
                ['produit_id' => $epices->id, 'quantite' => 1],
            ],
            'adresse_livraison' => '12 rue des Lilas, 33000 Bordeaux',
        ]);

        $reponse->assertCreated()
            ->assertJsonPath('message', __('messages.commande_creee'))
            ->assertJsonPath('commande.statut', StatutCommande::EnAttente->value)
            ->assertJsonPath('commande.adresse_livraison', '12 rue des Lilas, 33000 Bordeaux')
            ->assertJsonCount(2, 'commande.lignes')
            ->assertJsonPath('commande.livraison.transporteur', 'Paositra Malagasy')
            ->assertJsonPath('commande.livraison.statut_livraison', StatutLivraison::EnPreparation->value)
            ->assertJsonPath('commande.livraison.date_livraison_estimee', '2026-09-02')
            ->assertJsonPath('commande.livraison.date_envoi', null);

        $commandeId = (int) $reponse->json('commande.id');

        $this->assertDatabaseHas('commandes', [
            'id' => $commandeId,
            'client_id' => $client->id,
            'statut' => StatutCommande::EnAttente->value,
            'adresse_livraison' => '12 rue des Lilas, 33000 Bordeaux',
        ]);

        $this->assertDatabaseHas('ligne_commandes', [
            'commande_id' => $commandeId,
            'produit_id' => $vannerie->id,
            'quantite' => 2,
            'prix_unitaire' => '25000.00',
        ]);
        $this->assertDatabaseHas('ligne_commandes', [
            'commande_id' => $commandeId,
            'produit_id' => $epices->id,
            'quantite' => 1,
            'prix_unitaire' => '7500.00',
        ]);

        $this->assertDatabaseHas('livraisons', [
            'commande_id' => $commandeId,
            'transporteur' => 'Paositra Malagasy',
            'statut_livraison' => StatutLivraison::EnPreparation->value,
            'date_envoi' => null,
        ]);
    }

    #[Test]
    public function la_commande_calcule_correctement_le_montant_total(): void
    {
        $produit = Produit::factory()->auPrix(25000)->avecStock(10)->create();

        $this->connecte($this->client());

        $reponse = $this->postJson('/api/commandes', [
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 3]],
            'adresse_livraison' => 'Lot II M 14, Antananarivo',
        ])->assertCreated();

        $this->assertEqualsWithDelta(90000.0, (float) $reponse->json('commande.montant_total'), 0.01);
        $this->assertEqualsWithDelta(15000.0, (float) $reponse->json('commande.frais_livraison'), 0.01);

        $commande = Commande::findOrFail((int) $reponse->json('commande.id'));

        $this->assertEqualsWithDelta(90000.0, (float) $commande->montant_total, 0.01);
        $this->assertEqualsWithDelta(15000.0, (float) $commande->frais_livraison, 0.01);
    }

    #[Test]
    public function le_prix_envoye_par_le_client_est_ignore(): void
    {
        $produit = Produit::factory()->auPrix(120000)->avecStock(5)->create();

        $this->connecte($this->client());

        $reponse = $this->postJson('/api/commandes', [
            'lignes' => [[
                'produit_id' => $produit->id,
                'quantite' => 1,
                'prix_unitaire' => 1,
                'prix' => 1,
            ]],
            'adresse_livraison' => 'Lot II M 14, Antananarivo',
            'montant_total' => 1,
            'frais_livraison' => 0,
        ])->assertCreated();

        $this->assertEqualsWithDelta(135000.0, (float) $reponse->json('commande.montant_total'), 0.01);
        $this->assertDatabaseHas('ligne_commandes', [
            'produit_id' => $produit->id,
            'prix_unitaire' => '120000.00',
        ]);
    }

    #[Test]
    public function la_commande_decremente_le_stock(): void
    {
        $vannerie = Produit::factory()->auPrix(25000)->avecStock(8)->create();
        $epices = Produit::factory()->auPrix(7500)->avecStock(3)->create();

        $this->connecte($this->client());

        $this->postJson('/api/commandes', [
            'lignes' => [
                ['produit_id' => $vannerie->id, 'quantite' => 2],
                ['produit_id' => $epices->id, 'quantite' => 3],
            ],
            'adresse_livraison' => 'Lot II M 14, Antananarivo',
        ])->assertCreated();

        $this->assertSame(6, $vannerie->refresh()->stock);
        $this->assertSame(0, $epices->refresh()->stock);
    }

    #[Test]
    public function la_commande_echoue_si_le_stock_est_insuffisant_et_ne_persiste_rien(): void
    {
        $suffisant = Produit::factory()->auPrix(25000)->avecStock(8)->create();
        $insuffisant = Produit::factory()->auPrix(7500)->avecStock(1)->create();

        $this->connecte($this->client());

        $reponse = $this->postJson('/api/commandes', [
            'lignes' => [
                ['produit_id' => $suffisant->id, 'quantite' => 2],
                ['produit_id' => $insuffisant->id, 'quantite' => 4],
            ],
            'adresse_livraison' => 'Lot II M 14, Antananarivo',
        ]);

        $reponse->assertStatus(422)
            ->assertJsonPath('code', 'StockInsuffisantException')
            ->assertJsonPath('contexte.produit_id', $insuffisant->id)
            ->assertJsonPath('contexte.stock_disponible', 1)
            ->assertJsonPath('contexte.quantite_demandee', 4);

        $this->assertDatabaseCount('commandes', 0);
        $this->assertDatabaseCount('ligne_commandes', 0);
        $this->assertDatabaseCount('livraisons', 0);
        $this->assertSame(8, $suffisant->refresh()->stock);
        $this->assertSame(1, $insuffisant->refresh()->stock);
    }

    #[Test]
    public function la_commande_echoue_pour_un_produit_epuise(): void
    {
        $produit = Produit::factory()->epuise()->create();

        $this->connecte($this->client());

        $this->postJson('/api/commandes', [
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 1]],
            'adresse_livraison' => 'Lot II M 14, Antananarivo',
        ])->assertStatus(422)->assertJsonPath('code', 'StockInsuffisantException');

        $this->assertDatabaseCount('commandes', 0);
    }

    #[Test]
    public function la_commande_refuse_deux_lignes_pour_le_meme_produit(): void
    {
        $produit = Produit::factory()->avecStock(10)->create();

        $this->connecte($this->client());

        $this->postJson('/api/commandes', [
            'lignes' => [
                ['produit_id' => $produit->id, 'quantite' => 1],
                ['produit_id' => $produit->id, 'quantite' => 2],
            ],
            'adresse_livraison' => 'Lot II M 14, Antananarivo',
        ])->assertStatus(422)->assertJsonValidationErrors('lignes.0.produit_id');

        $this->assertDatabaseCount('commandes', 0);
    }

    #[Test]
    public function la_commande_retombe_sur_l_adresse_du_profil_client(): void
    {
        $produit = Produit::factory()->auPrix(10000)->avecStock(5)->create();

        $client = $this->connecte($this->client(['adresse_livraison' => 'Lot IVG 22, Antananarivo']));

        $this->postJson('/api/commandes', [
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 1]],
        ])->assertCreated()
            ->assertJsonPath('commande.adresse_livraison', 'Lot IVG 22, Antananarivo');

        $this->assertDatabaseHas('commandes', [
            'client_id' => $client->id,
            'adresse_livraison' => 'Lot IVG 22, Antananarivo',
        ]);
    }

    #[Test]
    public function la_commande_exige_une_adresse_quand_le_profil_n_en_a_pas(): void
    {
        $produit = Produit::factory()->avecStock(5)->create();

        $this->connecte($this->client(['adresse_livraison' => null]));

        $this->postJson('/api/commandes', [
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 1]],
        ])->assertStatus(422)->assertJsonValidationErrors('adresse_livraison');

        $this->assertDatabaseCount('commandes', 0);
    }

    #[Test]
    public function un_vendeur_ne_peut_pas_passer_commande(): void
    {
        $produit = Produit::factory()->avecStock(5)->create();

        [$vendeur] = $this->vendeurAvecBoutique();
        $this->connecte($vendeur);

        $this->postJson('/api/commandes', [
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 1]],
            'adresse_livraison' => 'Lot II M 14, Antananarivo',
        ])->assertForbidden();

        $this->assertDatabaseCount('commandes', 0);
    }

    #[Test]
    public function un_administrateur_ne_peut_pas_passer_commande(): void
    {
        $produit = Produit::factory()->avecStock(5)->create();

        $this->connecte($this->administrateur());

        $this->postJson('/api/commandes', [
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 1]],
            'adresse_livraison' => 'Lot II M 14, Antananarivo',
        ])->assertForbidden();

        $this->assertDatabaseCount('commandes', 0);
    }

    #[Test]
    public function la_commande_exige_une_authentification(): void
    {
        $produit = Produit::factory()->avecStock(5)->create();

        $this->postJson('/api/commandes', [
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 1]],
            'adresse_livraison' => 'Lot II M 14, Antananarivo',
        ])->assertUnauthorized();
    }
}
