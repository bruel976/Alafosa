<?php

declare(strict_types=1);

namespace Tests\Unit\Services;

use App\Enums\StatutCommande;
use App\Enums\StatutLivraison;
use App\Exceptions\PanierVideException;
use App\Exceptions\ProduitIndisponibleException;
use App\Exceptions\StockInsuffisantException;
use App\Exceptions\TransitionStatutInvalideException;
use App\Models\Commande;
use App\Models\LigneCommande;
use App\Models\Livraison;
use App\Models\Produit;
use App\Services\CommandeService;
use App\Services\LivraisonService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class CommandeServiceTest extends TestCase
{
    use RefreshDatabase;

    private CommandeService $service;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'livraison.frais_fixe' => 15000,
            'livraison.delai_jours' => 10,
            'livraison.transporteur_defaut' => 'Paositra Malagasy',
        ]);

        $this->service = new CommandeService(new LivraisonService);
    }

    #[Test]
    public function calculer_sous_total_multiplie_le_prix_en_base_par_la_quantite(): void
    {
        $vannerie = Produit::factory()->auPrix(25000)->avecStock(10)->create();
        $epices = Produit::factory()->auPrix(7500)->avecStock(10)->create();

        $lignes = [
            ['produit_id' => $vannerie->id, 'quantite' => 2],
            ['produit_id' => $epices->id, 'quantite' => 3],
        ];

        $this->assertSame(72500.0, $this->service->calculerSousTotal($lignes, $this->indexer($vannerie, $epices)));
    }

    #[Test]
    public function calculer_sous_total_arrondit_a_deux_decimales(): void
    {
        $produit = Produit::factory()->auPrix(1234.56)->avecStock(10)->create();

        $sousTotal = $this->service->calculerSousTotal(
            [['produit_id' => $produit->id, 'quantite' => 3]],
            $this->indexer($produit),
        );

        $this->assertSame(3703.68, $sousTotal);
    }

    #[Test]
    public function calculer_sous_total_echoue_si_le_produit_a_disparu(): void
    {
        $this->expectException(ProduitIndisponibleException::class);

        $this->service->calculerSousTotal(
            [['produit_id' => 4242, 'quantite' => 1]],
            new Collection,
        );
    }

    #[Test]
    public function verifier_stock_passe_quand_la_quantite_est_couverte(): void
    {
        $produit = Produit::factory()->avecStock(5)->create();

        $this->service->verifierStock(
            [['produit_id' => $produit->id, 'quantite' => 5]],
            $this->indexer($produit),
        );

        $this->assertTrue(true);
    }

    #[Test]
    public function verifier_stock_leve_une_exception_quand_la_quantite_depasse_le_stock(): void
    {
        $produit = Produit::factory()->avecStock(2)->create();

        try {
            $this->service->verifierStock(
                [['produit_id' => $produit->id, 'quantite' => 3]],
                $this->indexer($produit),
            );
            $this->fail('StockInsuffisantException attendue.');
        } catch (StockInsuffisantException $exception) {
            $this->assertSame(422, $exception->statusCode());
            $this->assertSame([
                'produit_id' => $produit->id,
                'stock_disponible' => 2,
                'quantite_demandee' => 3,
            ], $exception->context());
        }
    }

    #[Test]
    public function verifier_stock_signale_la_premiere_ligne_fautive(): void
    {
        $disponible = Produit::factory()->avecStock(10)->create();
        $epuise = Produit::factory()->epuise()->create();

        try {
            $this->service->verifierStock([
                ['produit_id' => $disponible->id, 'quantite' => 1],
                ['produit_id' => $epuise->id, 'quantite' => 1],
            ], $this->indexer($disponible, $epuise));
            $this->fail('StockInsuffisantException attendue.');
        } catch (StockInsuffisantException $exception) {
            $this->assertSame($epuise->id, $exception->context()['produit_id']);
        }
    }

    #[Test]
    public function estimer_additionne_les_lignes_et_les_frais(): void
    {
        $produit = Produit::factory()->auPrix(25000)->avecStock(4)->create();

        $estimation = $this->service->estimer([
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 2]],
        ]);

        $this->assertSame(50000.0, $estimation['sous_total']);
        $this->assertSame(15000.0, $estimation['frais_livraison']);
        $this->assertSame(65000.0, $estimation['montant_total']);
        $this->assertSame('MGA', $estimation['devise']);
        $this->assertSame(10, $estimation['delai_livraison_jours']);
        $this->assertTrue($estimation['panier_valide']);
        $this->assertTrue($estimation['lignes'][0]['stock_suffisant']);
    }

    #[Test]
    public function estimer_invalide_le_panier_quand_le_stock_manque(): void
    {
        $produit = Produit::factory()->auPrix(25000)->avecStock(1)->create();

        $estimation = $this->service->estimer([
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 2]],
        ]);

        $this->assertFalse($estimation['panier_valide']);
        $this->assertFalse($estimation['lignes'][0]['stock_suffisant']);
        $this->assertSame(50000.0, $estimation['sous_total']);
    }

    #[Test]
    public function estimer_refuse_un_panier_vide(): void
    {
        $this->expectException(PanierVideException::class);

        $this->service->estimer(['lignes' => []]);
    }

    #[Test]
    public function creer_ecrit_la_commande_ses_lignes_et_sa_livraison(): void
    {
        $client = $this->client(['adresse_livraison' => 'Lot IVG 22, Antananarivo']);
        $produit = Produit::factory()->auPrix(25000)->avecStock(5)->create();

        $commande = $this->service->creer([
            'lignes' => [['produit_id' => $produit->id, 'quantite' => 2]],
        ], $client);

        $this->assertSame(StatutCommande::EnAttente, $commande->statut);
        $this->assertSame($client->id, $commande->client_id);
        $this->assertSame('Lot IVG 22, Antananarivo', $commande->adresse_livraison);
        $this->assertEqualsWithDelta(65000.0, (float) $commande->montant_total, 0.01);
        $this->assertCount(1, $commande->lignes);
        $this->assertEqualsWithDelta(25000.0, (float) $commande->lignes->first()?->prix_unitaire, 0.01);
        $this->assertSame(StatutLivraison::EnPreparation, $commande->livraison?->statut_livraison);
        $this->assertSame(3, $produit->refresh()->stock);
    }

    #[Test]
    public function creer_annule_tout_quand_une_ligne_manque_de_stock(): void
    {
        $client = $this->client();
        $ok = Produit::factory()->auPrix(25000)->avecStock(5)->create();
        $court = Produit::factory()->auPrix(5000)->avecStock(1)->create();

        try {
            $this->service->creer([
                'lignes' => [
                    ['produit_id' => $ok->id, 'quantite' => 1],
                    ['produit_id' => $court->id, 'quantite' => 2],
                ],
            ], $client);
            $this->fail('StockInsuffisantException attendue.');
        } catch (StockInsuffisantException) {
        }

        $this->assertDatabaseCount('commandes', 0);
        $this->assertDatabaseCount('ligne_commandes', 0);
        $this->assertDatabaseCount('livraisons', 0);
        $this->assertSame(5, $ok->refresh()->stock);
        $this->assertSame(1, $court->refresh()->stock);
    }

    #[Test]
    public function changer_statut_refuse_une_transition_interdite(): void
    {
        $commande = $this->commandeAvecLigne(Produit::factory()->avecStock(5)->create(), 1, StatutCommande::Livree);

        $this->expectException(TransitionStatutInvalideException::class);

        $this->service->changerStatut($commande, StatutCommande::EnAttente, $this->administrateur());
    }

    #[Test]
    public function changer_statut_vers_annulee_reapprovisionne_le_stock(): void
    {
        $produit = Produit::factory()->avecStock(4)->create();
        $commande = $this->commandeAvecLigne($produit, 3, StatutCommande::EnAttente);

        $this->service->changerStatut($commande, StatutCommande::Annulee, $this->administrateur());

        $this->assertSame(7, $produit->refresh()->stock);
        $this->assertSame(StatutCommande::Annulee, $commande->refresh()->statut);
        $this->assertSame(StatutLivraison::Echec, $commande->livraison()->firstOrFail()->statut_livraison);
    }

    #[Test]
    public function changer_statut_vers_expediee_horodate_la_livraison(): void
    {
        $produit = Produit::factory()->avecStock(5)->create();
        $commande = $this->commandeAvecLigne($produit, 1, StatutCommande::EnPreparation);

        $this->service->changerStatut($commande, StatutCommande::Expediee, $this->administrateur());

        $livraison = $commande->livraison()->firstOrFail();

        $this->assertSame(StatutLivraison::Expediee, $livraison->statut_livraison);
        $this->assertNotNull($livraison->date_envoi);
        $this->assertSame(5, $produit->refresh()->stock);
    }

    #[Test]
    public function lister_pour_client_borne_la_taille_de_page(): void
    {
        $client = $this->client();
        Commande::factory()->count(3)->create(['client_id' => $client->id]);
        Commande::factory()->create();

        $this->assertSame(20, $this->service->listerPourClient($client)->perPage());
        $this->assertSame(100, $this->service->listerPourClient($client, 500)->perPage());
        $this->assertSame(20, $this->service->listerPourClient($client, 0)->perPage());
        $this->assertSame(3, $this->service->listerPourClient($client, 10)->total());
    }

    private function indexer(Produit ...$produits): Collection
    {
        $collection = (new Collection($produits))->keyBy('id');

        return $collection;
    }

    private function commandeAvecLigne(Produit $produit, int $quantite, StatutCommande $statut): Commande
    {
        $commande = Commande::factory()->create([
            'client_id' => $this->client()->id,
            'statut' => $statut,
        ]);

        LigneCommande::factory()->create([
            'commande_id' => $commande->id,
            'produit_id' => $produit->id,
            'quantite' => $quantite,
            'prix_unitaire' => $produit->prix,
        ]);

        Livraison::factory()->create([
            'commande_id' => $commande->id,
            'statut_livraison' => StatutLivraison::EnPreparation,
            'date_envoi' => null,
        ]);

        return $commande;
    }
}
