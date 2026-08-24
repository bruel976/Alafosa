<?php

declare(strict_types=1);

namespace Tests\Unit\Services;

use App\Exceptions\BoutiqueIntrouvableException;
use App\Models\Boutique;
use App\Models\Categorie;
use App\Models\Produit;
use App\Models\Utilisateur;
use App\Services\ProduitService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class ProduitServiceTest extends TestCase
{
    use RefreshDatabase;

    private ProduitService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->service = new ProduitService;
    }

    #[Test]
    public function index_applique_le_filtre_de_recherche_sur_le_nom_et_la_description(): void
    {
        Produit::factory()->create(['nom' => 'Vanille de Madagascar', 'description' => 'Épice']);
        Produit::factory()->create(['nom' => 'Panier', 'description' => 'Contient de la vanille séchée']);
        Produit::factory()->create(['nom' => 'Bijou', 'description' => 'Argent']);

        $resultat = $this->service->index([
            'q' => 'vanille',
            'categorie_id' => null,
            'boutique_id' => null,
            'prix_min' => null,
            'prix_max' => null,
            'tri' => 'recent',
            'per_page' => 20,
        ]);

        $this->assertSame(2, $resultat->total());
    }

    #[Test]
    public function index_filtre_par_intervalle_de_prix_et_trie_par_prix_croissant(): void
    {
        Produit::factory()->auPrix(1000)->create();
        Produit::factory()->auPrix(5000)->create();
        Produit::factory()->auPrix(9000)->create();

        $resultat = $this->service->index([
            'q' => null,
            'categorie_id' => null,
            'boutique_id' => null,
            'prix_min' => 2000,
            'prix_max' => 9500,
            'tri' => 'prix_asc',
            'per_page' => 20,
        ]);

        $this->assertSame(2, $resultat->total());
        $this->assertSame('5000.00', $resultat->items()[0]->prix);
    }

    #[Test]
    public function index_charge_categorie_et_boutique_pour_eviter_le_n_plus_1(): void
    {
        Produit::factory()->count(2)->create();

        $resultat = $this->service->index([
            'q' => null,
            'categorie_id' => null,
            'boutique_id' => null,
            'prix_min' => null,
            'prix_max' => null,
            'tri' => 'recent',
            'per_page' => 20,
        ]);

        foreach ($resultat->items() as $produit) {
            $this->assertTrue($produit->relationLoaded('categorie'));
            $this->assertTrue($produit->relationLoaded('boutique'));
        }
    }

    #[Test]
    public function creer_rattache_le_produit_a_la_boutique_du_vendeur(): void
    {
        $vendeur = Utilisateur::factory()->vendeur()->create();
        $boutique = Boutique::factory()->create(['vendeur_id' => $vendeur->id]);
        $categorie = Categorie::factory()->create();

        $produit = $this->service->creer($vendeur, [
            'nom' => 'Objet en bois',
            'description' => null,
            'prix' => 12000,
            'stock' => 3,
            'categorie_id' => $categorie->id,
        ]);

        $this->assertSame($boutique->id, $produit->boutique_id);
        $this->assertNotNull($produit->date_ajout);
    }

    #[Test]
    public function creer_leve_une_exception_si_le_vendeur_na_pas_de_boutique(): void
    {
        $vendeur = Utilisateur::factory()->vendeur()->create();
        $categorie = Categorie::factory()->create();

        $this->expectException(BoutiqueIntrouvableException::class);

        $this->service->creer($vendeur, [
            'nom' => 'Objet en bois',
            'prix' => 12000,
            'stock' => 3,
            'categorie_id' => $categorie->id,
        ]);
    }

    #[Test]
    public function mettre_a_jour_applique_uniquement_les_champs_fournis(): void
    {
        $produit = Produit::factory()->create(['nom' => 'Ancien nom', 'stock' => 5]);

        $misAJour = $this->service->mettreAJour($produit, ['stock' => 20]);

        $this->assertSame('Ancien nom', $misAJour->nom);
        $this->assertSame(20, $misAJour->stock);
    }

    #[Test]
    public function supprimer_supprime_le_produit(): void
    {
        $produit = Produit::factory()->create();

        $this->service->supprimer($produit);

        $this->assertDatabaseMissing('produits', ['id' => $produit->id]);
    }
}
