<?php

declare(strict_types=1);

namespace Tests\Feature\Catalogue;

use App\Models\Categorie;
use App\Models\Produit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class CategorieTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function la_liste_des_categories_est_publique_et_paginee(): void
    {
        Categorie::factory()->count(3)->create();

        $reponse = $this->getJson('/api/categories');

        $reponse->assertOk()
            ->assertJsonStructure([
                'data' => ['*' => ['id', 'nom', 'description', 'produits_count']],
                'links',
                'meta',
            ])
            ->assertJsonCount(3, 'data');
    }

    #[Test]
    public function un_administrateur_cree_une_categorie(): void
    {
        $admin = $this->administrateur();
        $this->connecte($admin);

        $reponse = $this->postJson('/api/categories', [
            'nom' => 'Vannerie',
            'description' => 'Objets tressés',
        ]);

        $reponse->assertCreated()->assertJsonPath('data.nom', 'Vannerie');
        $this->assertDatabaseHas('categories', ['nom' => 'Vannerie']);
    }

    #[Test]
    public function la_creation_refuse_un_nom_duplique(): void
    {
        Categorie::factory()->create(['nom' => 'Épices']);
        $admin = $this->administrateur();
        $this->connecte($admin);

        $reponse = $this->postJson('/api/categories', ['nom' => 'Épices']);

        $reponse->assertUnprocessable()->assertJsonValidationErrors(['nom']);
    }

    #[Test]
    public function un_administrateur_modifie_une_categorie_en_gardant_son_propre_nom(): void
    {
        $categorie = Categorie::factory()->create(['nom' => 'Bois']);
        $admin = $this->administrateur();
        $this->connecte($admin);

        $reponse = $this->putJson('/api/categories/'.$categorie->id, [
            'nom' => 'Bois',
            'description' => 'Objets en bois sculpté',
        ]);

        $reponse->assertOk()->assertJsonPath('data.description', 'Objets en bois sculpté');
    }

    #[Test]
    public function la_modification_refuse_un_nom_deja_pris_par_une_autre_categorie(): void
    {
        Categorie::factory()->create(['nom' => 'Textile']);
        $categorie = Categorie::factory()->create(['nom' => 'Bijoux']);
        $admin = $this->administrateur();
        $this->connecte($admin);

        $reponse = $this->putJson('/api/categories/'.$categorie->id, ['nom' => 'Textile']);

        $reponse->assertUnprocessable()->assertJsonValidationErrors(['nom']);
    }

    #[Test]
    public function la_suppression_dune_categorie_vide_reussit(): void
    {
        $categorie = Categorie::factory()->create();
        $admin = $this->administrateur();
        $this->connecte($admin);

        $reponse = $this->deleteJson('/api/categories/'.$categorie->id);

        $reponse->assertOk()->assertJsonPath('message', __('messages.categorie_supprimee'));
        $this->assertDatabaseMissing('categories', ['id' => $categorie->id]);
    }

    #[Test]
    public function la_suppression_dune_categorie_contenant_des_produits_est_refusee(): void
    {
        $categorie = Categorie::factory()->create();
        Produit::factory()->create(['categorie_id' => $categorie->id]);
        $admin = $this->administrateur();
        $this->connecte($admin);

        $reponse = $this->deleteJson('/api/categories/'.$categorie->id);

        $reponse->assertStatus(409);
        $this->assertDatabaseHas('categories', ['id' => $categorie->id]);
    }

    #[Test]
    public function un_client_ne_peut_pas_creer_de_categorie(): void
    {
        $client = $this->client();
        $this->connecte($client);

        $reponse = $this->postJson('/api/categories', ['nom' => 'Interdit']);

        $reponse->assertForbidden();
    }

    #[Test]
    public function un_vendeur_ne_peut_pas_supprimer_de_categorie(): void
    {
        $categorie = Categorie::factory()->create();
        $vendeur = $this->vendeur();
        $this->connecte($vendeur);

        $reponse = $this->deleteJson('/api/categories/'.$categorie->id);

        $reponse->assertForbidden();
        $this->assertDatabaseHas('categories', ['id' => $categorie->id]);
    }
}
