<?php

declare(strict_types=1);

namespace Tests\Feature\Catalogue;

use App\Models\Boutique;
use App\Models\Categorie;
use App\Models\Produit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class ProduitPublicTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function index_retourne_les_produits_avec_pagination(): void
    {
        Produit::factory()->count(3)->create();

        $reponse = $this->getJson('/api/produits');

        $reponse->assertOk()
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'nom', 'prix', 'stock', 'categorie', 'boutique'],
                ],
                'links',
                'meta',
            ])
            ->assertJsonCount(3, 'data');
    }

    #[Test]
    public function index_filtre_par_mot_cle_sur_le_nom_et_la_description(): void
    {
        Produit::factory()->create(['nom' => 'Panier en raphia', 'description' => 'Fait main']);
        Produit::factory()->create(['nom' => 'Bijou en argent', 'description' => 'Contient du RAPHIA tressé']);
        Produit::factory()->create(['nom' => 'Épices', 'description' => 'Vanille de Madagascar']);

        $reponse = $this->getJson('/api/produits?q=raphia');

        $reponse->assertOk()->assertJsonCount(2, 'data');
    }

    #[Test]
    public function index_filtre_par_categorie(): void
    {
        $categorie = Categorie::factory()->create();
        Produit::factory()->count(2)->create(['categorie_id' => $categorie->id]);
        Produit::factory()->count(3)->create();

        $reponse = $this->getJson('/api/produits?categorie_id='.$categorie->id);

        $reponse->assertOk()->assertJsonCount(2, 'data');
    }

    #[Test]
    public function index_filtre_par_boutique(): void
    {
        $boutique = Boutique::factory()->create();
        Produit::factory()->count(2)->create(['boutique_id' => $boutique->id]);
        Produit::factory()->count(4)->create();

        $reponse = $this->getJson('/api/produits?boutique_id='.$boutique->id);

        $reponse->assertOk()->assertJsonCount(2, 'data');
    }

    #[Test]
    public function index_filtre_par_intervalle_de_prix(): void
    {
        Produit::factory()->auPrix(1000)->create();
        Produit::factory()->auPrix(5000)->create();
        Produit::factory()->auPrix(9000)->create();

        $reponse = $this->getJson('/api/produits?prix_min=2000&prix_max=6000');

        $reponse->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.prix', 5000);
    }

    #[Test]
    public function index_refuse_prix_max_inferieur_a_prix_min(): void
    {
        $reponse = $this->getJson('/api/produits?prix_min=100&prix_max=10');

        $reponse->assertUnprocessable()->assertJsonValidationErrors(['prix_max']);
    }

    #[Test]
    public function index_trie_par_prix_croissant_et_decroissant(): void
    {
        Produit::factory()->auPrix(5000)->create();
        Produit::factory()->auPrix(1000)->create();
        Produit::factory()->auPrix(9000)->create();

        $croissant = $this->getJson('/api/produits?tri=prix_asc');
        $croissant->assertOk()
            ->assertJsonPath('data.0.prix', 1000)
            ->assertJsonPath('data.2.prix', 9000);

        $decroissant = $this->getJson('/api/produits?tri=prix_desc');
        $decroissant->assertOk()
            ->assertJsonPath('data.0.prix', 9000)
            ->assertJsonPath('data.2.prix', 1000);
    }

    #[Test]
    public function index_sans_resultat_retourne_un_tableau_vide_avec_pagination(): void
    {
        Produit::factory()->create(['nom' => 'Objet en bois sculpté']);

        $reponse = $this->getJson('/api/produits?q=inexistant-xyz');

        $reponse->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonStructure(['data', 'links', 'meta']);
    }

    #[Test]
    public function index_refuse_un_per_page_superieur_a_cent(): void
    {
        $reponse = $this->getJson('/api/produits?per_page=101');

        $reponse->assertUnprocessable()->assertJsonValidationErrors(['per_page']);
    }

    #[Test]
    public function index_ne_genere_pas_de_requetes_n_plus_1(): void
    {
        Produit::factory()->count(3)->create();

        DB::enableQueryLog();
        $this->getJson('/api/produits')->assertOk();
        $nombreDeRequetesAvecTroisProduits = count(DB::getQueryLog());
        DB::flushQueryLog();

        Produit::factory()->count(15)->create();
        DB::flushQueryLog();

        $this->getJson('/api/produits')->assertOk();
        $nombreDeRequetesAvecDixHuitProduits = count(DB::getQueryLog());
        DB::disableQueryLog();

        $this->assertSame($nombreDeRequetesAvecTroisProduits, $nombreDeRequetesAvecDixHuitProduits);
    }

    #[Test]
    public function show_retourne_le_detail_dun_produit(): void
    {
        $produit = Produit::factory()->create();

        $reponse = $this->getJson('/api/produits/'.$produit->id);

        $reponse->assertOk()
            ->assertJsonPath('data.id', $produit->id)
            ->assertJsonPath('data.boutique.id', $produit->boutique_id)
            ->assertJsonPath('data.categorie.id', $produit->categorie_id);
    }

    #[Test]
    public function show_produit_inexistant_retourne_404(): void
    {
        $reponse = $this->getJson('/api/produits/999999');

        $reponse->assertNotFound();
    }
}
