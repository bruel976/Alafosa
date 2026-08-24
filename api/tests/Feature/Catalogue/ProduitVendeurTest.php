<?php

declare(strict_types=1);

namespace Tests\Feature\Catalogue;

use App\Models\Boutique;
use App\Models\Categorie;
use App\Models\Produit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class ProduitVendeurTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function un_vendeur_cree_un_produit_rattache_a_sa_boutique(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $categorie = Categorie::factory()->create();
        $this->connecte($vendeur);

        $reponse = $this->postJson('/api/produits', [
            'nom' => 'Panier tressé',
            'description' => 'Fait main à Mayotte',
            'prix' => 15000,
            'stock' => 10,
            'categorie_id' => $categorie->id,
            'photos' => ['produits/panier.jpg'],
        ]);

        $reponse->assertCreated()
            ->assertJsonPath('data.nom', 'Panier tressé')
            ->assertJsonPath('data.boutique.id', $boutique->id);

        $this->assertDatabaseHas('produits', [
            'nom' => 'Panier tressé',
            'boutique_id' => $boutique->id,
        ]);
    }

    #[Test]
    public function le_boutique_id_fourni_par_le_client_est_ignore(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $autreBoutique = Boutique::factory()->create();
        $categorie = Categorie::factory()->create();
        $this->connecte($vendeur);

        $reponse = $this->postJson('/api/produits', [
            'nom' => 'Broderie',
            'prix' => 8000,
            'stock' => 5,
            'categorie_id' => $categorie->id,
            'boutique_id' => $autreBoutique->id,
        ]);

        $reponse->assertCreated()->assertJsonPath('data.boutique.id', $boutique->id);

        $this->assertDatabaseHas('produits', [
            'nom' => 'Broderie',
            'boutique_id' => $boutique->id,
        ]);
        $this->assertDatabaseMissing('produits', [
            'nom' => 'Broderie',
            'boutique_id' => $autreBoutique->id,
        ]);
    }

    #[Test]
    public function un_vendeur_sans_boutique_ne_peut_pas_creer_de_produit(): void
    {
        $vendeur = $this->vendeur();
        $categorie = Categorie::factory()->create();
        $this->connecte($vendeur);

        $reponse = $this->postJson('/api/produits', [
            'nom' => 'Sculpture en bois',
            'prix' => 20000,
            'stock' => 2,
            'categorie_id' => $categorie->id,
        ]);

        $reponse->assertNotFound();
    }

    #[Test]
    public function la_creation_refuse_un_prix_negatif(): void
    {
        [$vendeur] = $this->vendeurAvecBoutique();
        $categorie = Categorie::factory()->create();
        $this->connecte($vendeur);

        $reponse = $this->postJson('/api/produits', [
            'nom' => 'Produit invalide',
            'prix' => -100,
            'stock' => 1,
            'categorie_id' => $categorie->id,
        ]);

        $reponse->assertUnprocessable()->assertJsonValidationErrors(['prix']);
    }

    #[Test]
    public function la_creation_refuse_une_categorie_inexistante(): void
    {
        [$vendeur] = $this->vendeurAvecBoutique();
        $this->connecte($vendeur);

        $reponse = $this->postJson('/api/produits', [
            'nom' => 'Produit invalide',
            'prix' => 100,
            'stock' => 1,
            'categorie_id' => 999999,
        ]);

        $reponse->assertUnprocessable()->assertJsonValidationErrors(['categorie_id']);
    }

    #[Test]
    public function un_vendeur_modifie_un_produit_de_sa_propre_boutique(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->create(['boutique_id' => $boutique->id]);
        $this->connecte($vendeur);

        $reponse = $this->putJson('/api/produits/'.$produit->id, [
            'nom' => 'Nom mis à jour',
            'stock' => 42,
        ]);

        $reponse->assertOk()
            ->assertJsonPath('data.nom', 'Nom mis à jour')
            ->assertJsonPath('data.stock', 42);
    }

    #[Test]
    public function un_vendeur_ne_peut_pas_modifier_le_produit_dun_autre_vendeur(): void
    {
        [, $boutiqueA] = $this->vendeurAvecBoutique();
        [$vendeurB] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->create(['boutique_id' => $boutiqueA->id]);
        $this->connecte($vendeurB);

        $reponse = $this->putJson('/api/produits/'.$produit->id, ['nom' => 'Tentative']);

        $reponse->assertForbidden();
        $this->assertDatabaseHas('produits', ['id' => $produit->id, 'nom' => $produit->nom]);
    }

    #[Test]
    public function un_vendeur_supprime_un_produit_de_sa_propre_boutique(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->create(['boutique_id' => $boutique->id]);
        $this->connecte($vendeur);

        $reponse = $this->deleteJson('/api/produits/'.$produit->id);

        $reponse->assertOk()->assertJsonPath('message', __('messages.produit_supprime'));
        $this->assertDatabaseMissing('produits', ['id' => $produit->id]);
    }

    #[Test]
    public function un_vendeur_ne_peut_pas_supprimer_le_produit_dun_autre_vendeur(): void
    {
        [, $boutiqueA] = $this->vendeurAvecBoutique();
        [$vendeurB] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->create(['boutique_id' => $boutiqueA->id]);
        $this->connecte($vendeurB);

        $reponse = $this->deleteJson('/api/produits/'.$produit->id);

        $reponse->assertForbidden();
        $this->assertDatabaseHas('produits', ['id' => $produit->id]);
    }

    #[Test]
    public function un_client_ne_peut_pas_creer_de_produit(): void
    {
        $client = $this->client();
        $categorie = Categorie::factory()->create();
        $this->connecte($client);

        $reponse = $this->postJson('/api/produits', [
            'nom' => 'Produit interdit',
            'prix' => 100,
            'stock' => 1,
            'categorie_id' => $categorie->id,
        ]);

        $reponse->assertForbidden();
    }
}
