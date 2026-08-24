<?php

declare(strict_types=1);

namespace Tests\Feature\Commande;

use App\Enums\StatutCommande;
use App\Models\Boutique;
use App\Models\Commande;
use App\Models\LigneCommande;
use App\Models\Livraison;
use App\Models\Produit;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class ConsultationCommandeTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function un_client_liste_ses_propres_commandes_paginees(): void
    {
        $client = $this->connecte($this->client());
        $autreClient = $this->client();

        $this->commandeAvecLigne($client);
        $this->commandeAvecLigne($client);
        $this->commandeAvecLigne($autreClient);

        $reponse = $this->getJson('/api/commandes');

        $reponse->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonStructure([
                'data' => [['id', 'statut', 'montant_total', 'lignes_count', 'livraison']],
                'links',
                'meta' => ['current_page', 'per_page', 'total'],
            ])
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.per_page', 20)
            ->assertJsonPath('data.0.lignes_count', 1);
    }

    #[Test]
    public function la_liste_est_triee_par_date_de_commande_decroissante(): void
    {
        $client = $this->connecte($this->client());

        $ancienne = $this->commandeAvecLigne($client, ['date_commande' => now()->subDays(5)]);
        $recente = $this->commandeAvecLigne($client, ['date_commande' => now()]);

        $this->getJson('/api/commandes')
            ->assertOk()
            ->assertJsonPath('data.0.id', $recente->id)
            ->assertJsonPath('data.1.id', $ancienne->id);
    }

    #[Test]
    public function une_taille_de_page_hors_limites_est_refusee(): void
    {
        $client = $this->connecte($this->client());
        $this->commandeAvecLigne($client);

        $this->getJson('/api/commandes?per_page=1000')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('per_page');

        $this->getJson('/api/commandes?per_page=0')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('per_page');

        $this->getJson('/api/commandes?per_page=100')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 100);

        $this->getJson('/api/commandes?per_page=1')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 1);
    }

    #[Test]
    public function un_vendeur_ne_peut_pas_lister_les_commandes_client(): void
    {
        [$vendeur] = $this->vendeurAvecBoutique();
        $this->connecte($vendeur);

        $this->getJson('/api/commandes')->assertForbidden();
    }

    #[Test]
    public function le_client_proprietaire_consulte_le_detail_de_sa_commande(): void
    {
        $client = $this->connecte($this->client());
        $commande = $this->commandeAvecLigne($client);

        $this->getJson("/api/commandes/{$commande->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $commande->id)
            ->assertJsonStructure([
                'data' => [
                    'id', 'statut', 'transitions_autorisees', 'adresse_livraison',
                    'montant_total', 'frais_livraison', 'devise',
                    'lignes' => [['id', 'quantite', 'prix_unitaire', 'sous_total', 'produit']],
                    'livraison' => ['id', 'transporteur', 'statut_livraison'],
                    'client' => ['id', 'nom', 'prenom'],
                ],
            ]);
    }

    #[Test]
    public function un_client_ne_peut_pas_consulter_la_commande_d_un_autre_client(): void
    {
        $this->connecte($this->client());
        $commande = $this->commandeAvecLigne($this->client());

        $this->getJson("/api/commandes/{$commande->id}")->assertForbidden();
    }

    #[Test]
    public function le_vendeur_concerne_consulte_la_commande(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->create(['boutique_id' => $boutique->id]);

        $commande = $this->commandeAvecLigne($this->client(), [], $produit);

        $this->connecte($vendeur);

        $this->getJson("/api/commandes/{$commande->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $commande->id);
    }

    #[Test]
    public function un_vendeur_non_concerne_recoit_une_erreur_403(): void
    {
        [$vendeurEtranger] = $this->vendeurAvecBoutique();

        $autreBoutique = Boutique::factory()->create();
        $produit = Produit::factory()->create(['boutique_id' => $autreBoutique->id]);

        $commande = $this->commandeAvecLigne($this->client(), [], $produit);

        $this->connecte($vendeurEtranger);

        $this->getJson("/api/commandes/{$commande->id}")->assertForbidden();
    }

    #[Test]
    public function un_administrateur_consulte_n_importe_quelle_commande(): void
    {
        $commande = $this->commandeAvecLigne($this->client());

        $this->connecte($this->administrateur());

        $this->getJson("/api/commandes/{$commande->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $commande->id);
    }

    #[Test]
    public function une_commande_inexistante_renvoie_404(): void
    {
        $this->connecte($this->client());

        $this->getJson('/api/commandes/99999')->assertNotFound();
    }

    #[Test]
    public function le_detail_exige_une_authentification(): void
    {
        $commande = $this->commandeAvecLigne($this->client());

        $this->getJson("/api/commandes/{$commande->id}")->assertUnauthorized();
    }

    private function commandeAvecLigne(
        Utilisateur $client,
        array $attributs = [],
        ?Produit $produit = null,
    ): Commande {
        $produit ??= Produit::factory()->auPrix(20000)->avecStock(10)->create();

        $commande = Commande::factory()->create($attributs + [
            'client_id' => $client->id,
            'statut' => StatutCommande::EnAttente,
            'montant_total' => 35000,
            'frais_livraison' => 15000,
        ]);

        LigneCommande::factory()->create([
            'commande_id' => $commande->id,
            'produit_id' => $produit->id,
            'quantite' => 1,
            'prix_unitaire' => 20000,
        ]);

        Livraison::factory()->create(['commande_id' => $commande->id]);

        return $commande;
    }
}
