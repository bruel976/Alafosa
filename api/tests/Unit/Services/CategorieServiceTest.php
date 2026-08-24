<?php

declare(strict_types=1);

namespace Tests\Unit\Services;

use App\Exceptions\CategorieUtiliseeException;
use App\Models\Categorie;
use App\Models\Produit;
use App\Services\CategorieService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class CategorieServiceTest extends TestCase
{
    use RefreshDatabase;

    private CategorieService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->service = new CategorieService;
    }

    #[Test]
    public function index_retourne_le_nombre_de_produits_par_categorie(): void
    {
        $categorie = Categorie::factory()->create();
        Produit::factory()->count(2)->create(['categorie_id' => $categorie->id]);

        $resultat = $this->service->index(20);

        $trouvee = collect($resultat->items())->firstWhere('id', $categorie->id);
        $this->assertSame(2, $trouvee->produits_count);
    }

    #[Test]
    public function index_borne_le_per_page_a_cent(): void
    {
        Categorie::factory()->count(3)->create();

        $resultat = $this->service->index(500);

        $this->assertSame(100, $resultat->perPage());
    }

    #[Test]
    public function index_impose_un_minimum_dun_element_par_page(): void
    {
        Categorie::factory()->count(3)->create();

        $resultat = $this->service->index(0);

        $this->assertSame(1, $resultat->perPage());
    }

    #[Test]
    public function creer_enregistre_une_nouvelle_categorie(): void
    {
        $categorie = $this->service->creer(['nom' => 'Épices', 'description' => 'Vanille, girofle']);

        $this->assertDatabaseHas('categories', ['id' => $categorie->id, 'nom' => 'Épices']);
    }

    #[Test]
    public function mettre_a_jour_modifie_les_champs_fournis(): void
    {
        $categorie = Categorie::factory()->create(['nom' => 'Bois']);

        $miseAJour = $this->service->mettreAJour($categorie, ['description' => 'Objets sculptés']);

        $this->assertSame('Bois', $miseAJour->nom);
        $this->assertSame('Objets sculptés', $miseAJour->description);
    }

    #[Test]
    public function supprimer_efface_une_categorie_vide(): void
    {
        $categorie = Categorie::factory()->create();

        $this->service->supprimer($categorie);

        $this->assertDatabaseMissing('categories', ['id' => $categorie->id]);
    }

    #[Test]
    public function supprimer_refuse_une_categorie_contenant_des_produits(): void
    {
        $categorie = Categorie::factory()->create();
        Produit::factory()->create(['categorie_id' => $categorie->id]);

        $this->expectException(CategorieUtiliseeException::class);

        $this->service->supprimer($categorie);
    }
}
