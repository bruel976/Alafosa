<?php

declare(strict_types=1);

namespace Tests\Feature\Commande;

use App\Enums\StatutCommande;
use App\Enums\StatutLivraison;
use App\Models\Boutique;
use App\Models\Commande;
use App\Models\LigneCommande;
use App\Models\Livraison;
use App\Models\Produit;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class StatutCommandeTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function le_vendeur_concerne_met_a_jour_le_statut(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->avecStock(10)->create(['boutique_id' => $boutique->id]);
        $commande = $this->commande($produit, statut: StatutCommande::EnAttente);

        $this->connecte($vendeur);

        $this->patchJson("/api/commandes/{$commande->id}/statut", [
            'statut' => StatutCommande::Confirmee->value,
        ])->assertOk()
            ->assertJsonPath('message', __('messages.statut_mis_a_jour'))
            ->assertJsonPath('commande.statut', StatutCommande::Confirmee->value);

        $this->assertDatabaseHas('commandes', [
            'id' => $commande->id,
            'statut' => StatutCommande::Confirmee->value,
        ]);
    }

    #[Test]
    public function le_passage_a_expediee_met_la_livraison_a_jour(): void
    {
        Carbon::setTestNow('2026-08-23 10:00:00');

        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->avecStock(10)->create(['boutique_id' => $boutique->id]);
        $commande = $this->commande($produit, statut: StatutCommande::EnPreparation);

        $this->connecte($vendeur);

        $this->patchJson("/api/commandes/{$commande->id}/statut", [
            'statut' => StatutCommande::Expediee->value,
        ])->assertOk()
            ->assertJsonPath('commande.livraison.statut_livraison', StatutLivraison::Expediee->value);

        $livraison = $commande->livraison()->firstOrFail();

        $this->assertSame(StatutLivraison::Expediee, $livraison->statut_livraison);
        $this->assertNotNull($livraison->date_envoi);
        $this->assertSame('2026-08-23 10:00:00', $livraison->date_envoi->format('Y-m-d H:i:s'));
    }

    #[Test]
    public function le_passage_a_livree_cloture_la_livraison(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->avecStock(10)->create(['boutique_id' => $boutique->id]);
        $commande = $this->commande($produit, statut: StatutCommande::Expediee);

        $this->connecte($vendeur);

        $this->patchJson("/api/commandes/{$commande->id}/statut", [
            'statut' => StatutCommande::Livree->value,
        ])->assertOk()
            ->assertJsonPath('commande.livraison.statut_livraison', StatutLivraison::Livree->value);

        $this->assertDatabaseHas('livraisons', [
            'commande_id' => $commande->id,
            'statut_livraison' => StatutLivraison::Livree->value,
        ]);
    }

    #[Test]
    public function l_annulation_reapprovisionne_le_stock_et_fait_echouer_la_livraison(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->avecStock(5)->create(['boutique_id' => $boutique->id]);
        $commande = $this->commande($produit, quantite: 3, statut: StatutCommande::EnAttente);

        $this->assertSame(5, $produit->refresh()->stock);

        $this->connecte($vendeur);

        $this->patchJson("/api/commandes/{$commande->id}/statut", [
            'statut' => StatutCommande::Annulee->value,
        ])->assertOk()
            ->assertJsonPath('commande.statut', StatutCommande::Annulee->value)
            ->assertJsonPath('commande.livraison.statut_livraison', StatutLivraison::Echec->value);

        $this->assertSame(8, $produit->refresh()->stock);

        $this->assertDatabaseHas('livraisons', [
            'commande_id' => $commande->id,
            'statut_livraison' => StatutLivraison::Echec->value,
        ]);
    }

    #[Test]
    public function une_transition_invalide_est_refusee(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->avecStock(10)->create(['boutique_id' => $boutique->id]);
        $commande = $this->commande($produit, statut: StatutCommande::Livree);

        $this->connecte($vendeur);

        $this->patchJson("/api/commandes/{$commande->id}/statut", [
            'statut' => StatutCommande::EnAttente->value,
        ])->assertStatus(422)
            ->assertJsonPath('code', 'TransitionStatutInvalideException')
            ->assertJsonPath('contexte.statut_actuel', StatutCommande::Livree->value)
            ->assertJsonPath('contexte.statut_cible', StatutCommande::EnAttente->value);

        $this->assertDatabaseHas('commandes', [
            'id' => $commande->id,
            'statut' => StatutCommande::Livree->value,
        ]);
    }

    #[Test]
    public function une_transition_invalide_n_annule_pas_le_stock(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->avecStock(5)->create(['boutique_id' => $boutique->id]);
        $commande = $this->commande($produit, quantite: 2, statut: StatutCommande::Livree);

        $this->connecte($vendeur);

        $this->patchJson("/api/commandes/{$commande->id}/statut", [
            'statut' => StatutCommande::Annulee->value,
        ])->assertStatus(422);

        $this->assertSame(5, $produit->refresh()->stock);
        $this->assertDatabaseHas('livraisons', [
            'commande_id' => $commande->id,
            'statut_livraison' => StatutLivraison::EnPreparation->value,
        ]);
    }

    #[Test]
    public function un_statut_inconnu_est_rejete_par_la_validation(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->avecStock(10)->create(['boutique_id' => $boutique->id]);
        $commande = $this->commande($produit);

        $this->connecte($vendeur);

        $this->patchJson("/api/commandes/{$commande->id}/statut", ['statut' => 'en_orbite'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('statut');
    }

    #[Test]
    public function le_statut_est_obligatoire(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = Produit::factory()->avecStock(10)->create(['boutique_id' => $boutique->id]);
        $commande = $this->commande($produit);

        $this->connecte($vendeur);

        $this->patchJson("/api/commandes/{$commande->id}/statut", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('statut');
    }

    #[Test]
    public function un_vendeur_non_concerne_ne_peut_pas_changer_le_statut(): void
    {
        [$vendeurEtranger] = $this->vendeurAvecBoutique();

        $autreBoutique = Boutique::factory()->create();
        $produit = Produit::factory()->avecStock(10)->create(['boutique_id' => $autreBoutique->id]);
        $commande = $this->commande($produit);

        $this->connecte($vendeurEtranger);

        $this->patchJson("/api/commandes/{$commande->id}/statut", [
            'statut' => StatutCommande::Confirmee->value,
        ])->assertForbidden();

        $this->assertDatabaseHas('commandes', [
            'id' => $commande->id,
            'statut' => StatutCommande::EnAttente->value,
        ]);
    }

    #[Test]
    public function un_client_ne_peut_pas_changer_le_statut(): void
    {
        $produit = Produit::factory()->avecStock(10)->create();
        $commande = $this->commande($produit);

        $this->connecte($this->client());

        $this->patchJson("/api/commandes/{$commande->id}/statut", [
            'statut' => StatutCommande::Confirmee->value,
        ])->assertForbidden();
    }

    #[Test]
    public function le_changement_de_statut_exige_une_authentification(): void
    {
        $produit = Produit::factory()->avecStock(10)->create();
        $commande = $this->commande($produit);

        $this->patchJson("/api/commandes/{$commande->id}/statut", [
            'statut' => StatutCommande::Confirmee->value,
        ])->assertUnauthorized();
    }

    private function commande(
        Produit $produit,
        int $quantite = 1,
        StatutCommande $statut = StatutCommande::EnAttente,
        ?Utilisateur $client = null,
    ): Commande {
        $client ??= $this->client();

        $commande = Commande::factory()->create([
            'client_id' => $client->id,
            'statut' => $statut,
            'montant_total' => 35000,
            'frais_livraison' => 15000,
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
