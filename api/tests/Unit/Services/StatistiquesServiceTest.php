<?php

declare(strict_types=1);

namespace Tests\Unit\Services;

use App\Enums\StatutCommande;
use App\Models\Boutique;
use App\Models\Commande;
use App\Models\LigneCommande;
use App\Models\Produit;
use App\Services\StatistiquesService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class StatistiquesServiceTest extends TestCase
{
    use RefreshDatabase;

    private StatistiquesService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->service = new StatistiquesService;
    }

    private function ligne(Commande $commande, Produit $produit, int $quantite, float $prixUnitaire): void
    {
        LigneCommande::factory()->create([
            'commande_id' => $commande->id,
            'produit_id' => $produit->id,
            'quantite' => $quantite,
            'prix_unitaire' => $prixUnitaire,
        ]);
    }

    #[Test]
    public function elle_exclut_les_commandes_annulees_du_chiffre_daffaires_mais_les_compte_par_statut(): void
    {
        $boutique = Boutique::factory()->create();
        $produit = Produit::factory()->create(['boutique_id' => $boutique->id, 'stock' => 10]);

        $confirmee = Commande::factory()->withStatut(StatutCommande::Confirmee)->create();
        $this->ligne($confirmee, $produit, 2, 1000);

        $annulee = Commande::factory()->withStatut(StatutCommande::Annulee)->create();
        $this->ligne($annulee, $produit, 5, 1000);

        $statistiques = $this->service->pourBoutique($boutique);

        $this->assertSame(1, $statistiques['ventes']['commandes_total']);
        $this->assertSame(2, $statistiques['ventes']['articles_vendus']);
        $this->assertSame(2000.0, $statistiques['ventes']['chiffre_affaires']);
        $this->assertSame(2000.0, $statistiques['ventes']['panier_moyen']);

        $this->assertSame(1, $statistiques['commandes_par_statut']['confirmee']);
        $this->assertSame(1, $statistiques['commandes_par_statut']['annulee']);
    }

    #[Test]
    public function elle_ne_fait_pas_fuir_les_ventes_dune_autre_boutique(): void
    {
        $boutiqueA = Boutique::factory()->create();
        $produitA = Produit::factory()->create(['boutique_id' => $boutiqueA->id]);
        $commandeA = Commande::factory()->withStatut(StatutCommande::Confirmee)->create();
        $this->ligne($commandeA, $produitA, 1, 1000);

        $boutiqueB = Boutique::factory()->create();
        $produitB = Produit::factory()->create(['boutique_id' => $boutiqueB->id]);
        $commandeB = Commande::factory()->withStatut(StatutCommande::Confirmee)->create();
        $this->ligne($commandeB, $produitB, 100, 9999);

        $statistiques = $this->service->pourBoutique($boutiqueA);

        $this->assertSame(1, $statistiques['ventes']['commandes_total']);
        $this->assertSame(1000.0, $statistiques['ventes']['chiffre_affaires']);
    }

    #[Test]
    public function le_panier_moyen_et_les_compteurs_sont_a_zero_sans_aucune_vente(): void
    {
        $boutique = Boutique::factory()->create();

        $statistiques = $this->service->pourBoutique($boutique);

        $this->assertSame(0, $statistiques['catalogue']['produits_total']);
        $this->assertSame(0, $statistiques['ventes']['commandes_total']);
        $this->assertSame(0, $statistiques['ventes']['articles_vendus']);
        $this->assertSame(0.0, $statistiques['ventes']['chiffre_affaires']);
        $this->assertSame(0.0, $statistiques['ventes']['panier_moyen']);
        $this->assertSame([], $statistiques['commandes_par_statut']);
        $this->assertSame([], $statistiques['meilleurs_produits']);
    }

    #[Test]
    public function les_meilleurs_produits_sont_tries_par_quantite_vendue_hors_annulees(): void
    {
        $boutique = Boutique::factory()->create();
        $produit1 = Produit::factory()->create(['boutique_id' => $boutique->id]);
        $produit2 = Produit::factory()->create(['boutique_id' => $boutique->id]);

        $commande1 = Commande::factory()->withStatut(StatutCommande::Confirmee)->create();
        $this->ligne($commande1, $produit1, 5, 1000);

        $commande2 = Commande::factory()->withStatut(StatutCommande::Livree)->create();
        $this->ligne($commande2, $produit2, 7, 500);

        $commandeAnnulee = Commande::factory()->withStatut(StatutCommande::Annulee)->create();
        $this->ligne($commandeAnnulee, $produit2, 50, 500);

        $statistiques = $this->service->pourBoutique($boutique);
        $meilleurs = $statistiques['meilleurs_produits'];

        $this->assertCount(2, $meilleurs);
        $this->assertSame($produit2->id, $meilleurs[0]['produit_id']);
        $this->assertSame(7, $meilleurs[0]['quantite_vendue']);
        $this->assertSame(3500.0, $meilleurs[0]['chiffre_affaires']);
        $this->assertSame($produit1->id, $meilleurs[1]['produit_id']);
        $this->assertSame(5, $meilleurs[1]['quantite_vendue']);
    }

    #[Test]
    public function la_statistique_catalogue_compte_le_stock_en_agregat_sql(): void
    {
        $boutique = Boutique::factory()->create();
        Produit::factory()->create(['boutique_id' => $boutique->id, 'stock' => 10]);
        Produit::factory()->create(['boutique_id' => $boutique->id, 'stock' => 0]);
        Produit::factory()->create(['boutique_id' => $boutique->id, 'stock' => 5]);

        $statistiques = $this->service->pourBoutique($boutique);

        $this->assertSame([
            'produits_total' => 3,
            'produits_en_stock' => 2,
            'produits_epuises' => 1,
            'stock_total' => 15,
        ], $statistiques['catalogue']);
    }
}
