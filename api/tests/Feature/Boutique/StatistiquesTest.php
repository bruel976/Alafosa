<?php

declare(strict_types=1);

namespace Tests\Feature\Boutique;

use App\Enums\StatutCommande;
use App\Models\Commande;
use App\Models\LigneCommande;
use App\Models\Produit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class StatistiquesTest extends TestCase
{
    use RefreshDatabase;

    private function ligne(Commande $commande, Produit $produit, int $quantite, float $prixUnitaire): LigneCommande
    {
        return LigneCommande::factory()->create([
            'commande_id' => $commande->id,
            'produit_id' => $produit->id,
            'quantite' => $quantite,
            'prix_unitaire' => $prixUnitaire,
        ]);
    }

    #[Test]
    public function elle_calcule_les_valeurs_exactes_et_exclut_les_boutiques_tierces(): void
    {
        [$vendeurA, $boutiqueA] = $this->vendeurAvecBoutique();
        $produit1 = Produit::factory()->create(['boutique_id' => $boutiqueA->id, 'stock' => 10]);
        $produit2 = Produit::factory()->create(['boutique_id' => $boutiqueA->id, 'stock' => 0]);
        Produit::factory()->create(['boutique_id' => $boutiqueA->id, 'stock' => 5]);

        $commande1 = Commande::factory()->withStatut(StatutCommande::Confirmee)->create();
        $this->ligne($commande1, $produit1, 2, 1000);
        $this->ligne($commande1, $produit2, 1, 500);

        $commande2 = Commande::factory()->withStatut(StatutCommande::EnAttente)->create();
        $this->ligne($commande2, $produit1, 3, 1000);

        $commande3 = Commande::factory()->withStatut(StatutCommande::Annulee)->create();
        $this->ligne($commande3, $produit1, 5, 1000);

        $commande4 = Commande::factory()->withStatut(StatutCommande::Livree)->create();
        $this->ligne($commande4, $produit2, 6, 500);

        [, $boutiqueB] = $this->vendeurAvecBoutique();
        $produitB = Produit::factory()->create(['boutique_id' => $boutiqueB->id]);
        $commandeB = Commande::factory()->withStatut(StatutCommande::Confirmee)->create();
        $this->ligne($commandeB, $produitB, 100, 9999);

        $this->connecte($vendeurA);
        $reponse = $this->getJson('/api/boutiques/moi/statistiques');

        $reponse->assertOk();

        $reponse->assertJsonPath('data.boutique.id', $boutiqueA->id)
            ->assertJsonPath('data.catalogue.produits_total', 3)
            ->assertJsonPath('data.catalogue.produits_en_stock', 2)
            ->assertJsonPath('data.catalogue.produits_epuises', 1)
            ->assertJsonPath('data.catalogue.stock_total', 15)
            ->assertJsonPath('data.ventes.commandes_total', 3)
            ->assertJsonPath('data.ventes.articles_vendus', 12)
            ->assertJsonPath('data.ventes.chiffre_affaires', 8500)
            ->assertJsonPath('data.ventes.panier_moyen', 2833.33)
            ->assertJsonPath('data.ventes.devise', 'MGA')
            ->assertJsonPath('data.commandes_par_statut.confirmee', 1)
            ->assertJsonPath('data.commandes_par_statut.en_attente', 1)
            ->assertJsonPath('data.commandes_par_statut.annulee', 1)
            ->assertJsonPath('data.commandes_par_statut.livree', 1);

        $meilleurs = $reponse->json('data.meilleurs_produits');
        $this->assertCount(2, $meilleurs);
        $this->assertSame($produit2->id, $meilleurs[0]['produit_id']);
        $this->assertSame(7, $meilleurs[0]['quantite_vendue']);
        $this->assertSame($produit1->id, $meilleurs[1]['produit_id']);
        $this->assertSame(5, $meilleurs[1]['quantite_vendue']);
    }

    #[Test]
    public function une_boutique_sans_vente_renvoie_des_compteurs_a_zero(): void
    {
        [$vendeur] = $this->vendeurAvecBoutique();
        $this->connecte($vendeur);

        $reponse = $this->getJson('/api/boutiques/moi/statistiques');

        $reponse->assertOk()
            ->assertJsonPath('data.catalogue.produits_total', 0)
            ->assertJsonPath('data.ventes.commandes_total', 0)
            ->assertJsonPath('data.ventes.articles_vendus', 0)
            ->assertJsonPath('data.ventes.chiffre_affaires', 0)
            ->assertJsonPath('data.ventes.panier_moyen', 0)
            ->assertJsonPath('data.commandes_par_statut', [])
            ->assertJsonPath('data.meilleurs_produits', []);
    }

    #[Test]
    public function un_vendeur_sans_boutique_recoit_404(): void
    {
        $vendeur = $this->vendeur();
        $this->connecte($vendeur);

        $reponse = $this->getJson('/api/boutiques/moi/statistiques');

        $reponse->assertNotFound();
    }

    #[Test]
    public function un_client_recoit_403(): void
    {
        $client = $this->client();
        $this->connecte($client);

        $reponse = $this->getJson('/api/boutiques/moi/statistiques');

        $reponse->assertForbidden();
    }

    #[Test]
    public function le_nombre_de_requetes_reste_stable_quand_on_ajoute_des_produits_et_commandes(): void
    {
        [$vendeurPetit, $boutiquePetite] = $this->vendeurAvecBoutique();
        $produitPetit = Produit::factory()->create(['boutique_id' => $boutiquePetite->id]);
        $commandePetite = Commande::factory()->withStatut(StatutCommande::Confirmee)->create();
        $this->ligne($commandePetite, $produitPetit, 1, 1000);

        $this->connecte($vendeurPetit);
        DB::enableQueryLog();
        $this->getJson('/api/boutiques/moi/statistiques')->assertOk();
        $requetesPetiteBoutique = count(DB::getQueryLog());
        DB::flushQueryLog();

        [$vendeurGros, $boutiqueGrosse] = $this->vendeurAvecBoutique();
        Produit::factory()->count(10)->create(['boutique_id' => $boutiqueGrosse->id]);
        $produitGros = Produit::factory()->create(['boutique_id' => $boutiqueGrosse->id]);
        for ($i = 0; $i < 5; $i++) {
            $autreCommande = Commande::factory()->withStatut(StatutCommande::Confirmee)->create();
            $this->ligne($autreCommande, $produitGros, 1, 1000);
        }

        $this->connecte($vendeurGros);
        DB::flushQueryLog();
        $this->getJson('/api/boutiques/moi/statistiques')->assertOk();
        $requetesGrosseBoutique = count(DB::getQueryLog());
        DB::disableQueryLog();

        $this->assertSame($requetesPetiteBoutique, $requetesGrosseBoutique);
    }
}
