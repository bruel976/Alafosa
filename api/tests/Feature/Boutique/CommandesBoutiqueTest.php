<?php

declare(strict_types=1);

namespace Tests\Feature\Boutique;

use App\Enums\StatutCommande;
use App\Models\Boutique;
use App\Models\Commande;
use App\Models\LigneCommande;
use App\Models\Livraison;
use App\Models\Produit;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class CommandesBoutiqueTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function un_vendeur_liste_les_commandes_de_sa_boutique_paginees(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = $this->produitDe($boutique);
        $client = $this->client();

        $this->commandeAvecLignes($client, [[$produit, 2, 30000.0]]);
        $this->commandeAvecLignes($client, [[$produit, 1, 30000.0]]);

        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonStructure([
                'data' => [[
                    'id', 'date_commande', 'statut', 'transitions_autorisees', 'adresse_livraison',
                    'client' => ['id', 'nom', 'prenom'],
                    'lignes' => [['id', 'quantite', 'prix_unitaire', 'sous_total', 'produit']],
                    'lignes_count', 'articles_boutique', 'montant_boutique', 'devise',
                    'livraison' => ['id', 'transporteur', 'statut_livraison'],
                ]],
                'links',
                'meta' => ['current_page', 'per_page', 'total'],
            ])
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.per_page', 20)
            ->assertJsonPath('data.0.devise', 'MGA');
    }

    #[Test]
    public function la_liste_est_triee_du_plus_recent_au_plus_ancien_par_defaut(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = $this->produitDe($boutique);
        $client = $this->client();

        $ancienne = $this->commandeAvecLignes($client, [[$produit, 1, 10000.0]], ['date_commande' => now()->subDays(5)]);
        $recente = $this->commandeAvecLignes($client, [[$produit, 1, 10000.0]], ['date_commande' => now()]);

        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes')
            ->assertOk()
            ->assertJsonPath('data.0.id', $recente->id)
            ->assertJsonPath('data.1.id', $ancienne->id);
    }

    #[Test]
    public function une_commande_qui_ne_concerne_que_une_autre_boutique_n_apparait_pas(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $sienne = $this->commandeAvecLignes($this->client(), [[$this->produitDe($boutique), 1, 10000.0]]);

        $autreBoutique = Boutique::factory()->create();
        $etrangere = $this->commandeAvecLignes($this->client(), [[$this->produitDe($autreBoutique), 1, 10000.0]]);

        $this->connecte($vendeur);

        $reponse = $this->getJson('/api/boutiques/moi/commandes')->assertOk();

        $reponse->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $sienne->id);

        $this->assertNotContains($etrangere->id, $reponse->json('data.*.id'));
    }

    #[Test]
    public function une_commande_mixte_ne_montre_au_vendeur_que_ses_propres_lignes(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $sien = $this->produitDe($boutique);
        $autreSien = $this->produitDe($boutique);
        $concurrent = $this->produitDe(Boutique::factory()->create());

        $commande = $this->commandeAvecLignes($this->client(), [
            [$sien, 2, 30000.0],
            [$autreSien, 1, 30000.0],
            [$concurrent, 4, 100000.0],
        ], ['montant_total' => 505000]);

        $this->connecte($vendeur);

        $reponse = $this->getJson('/api/boutiques/moi/commandes')
            ->assertOk()
            ->assertJsonPath('data.0.id', $commande->id)
            ->assertJsonCount(2, 'data.0.lignes')
            ->assertJsonPath('data.0.lignes_count', 2)
            ->assertJsonPath('data.0.articles_boutique', 3)
            ->assertJsonPath('data.0.montant_boutique', 90000);

        $identifiantsProduits = $reponse->json('data.0.lignes.*.produit.id');

        $this->assertEqualsCanonicalizing([$sien->id, $autreSien->id], $identifiantsProduits);
        $this->assertNotContains($concurrent->id, $identifiantsProduits);

        $this->getJson("/api/boutiques/moi/commandes/{$commande->id}")
            ->assertOk()
            ->assertJsonCount(2, 'data.lignes')
            ->assertJsonPath('data.montant_boutique', 90000)
            ->assertJsonPath('data.articles_boutique', 3);
    }

    #[Test]
    public function le_montant_total_global_de_la_commande_n_est_jamais_expose(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $commande = $this->commandeAvecLignes(
            $this->client(),
            [[$this->produitDe($boutique), 1, 30000.0], [$this->produitDe(Boutique::factory()->create()), 3, 90000.0]],
            ['montant_total' => 300000],
        );

        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes')
            ->assertOk()
            ->assertJsonMissingPath('data.0.montant_total')
            ->assertJsonMissingPath('data.0.frais_livraison');

        $this->getJson("/api/boutiques/moi/commandes/{$commande->id}")
            ->assertOk()
            ->assertJsonMissingPath('data.montant_total')
            ->assertJsonMissingPath('data.frais_livraison');
    }

    #[Test]
    public function le_filtre_statut_ne_retourne_que_les_commandes_de_ce_statut(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = $this->produitDe($boutique);

        $enAttente = $this->commandeAvecLignes($this->client(), [[$produit, 1, 10000.0]]);
        $this->commandeAvecLignes(
            $this->client(),
            [[$produit, 1, 10000.0]],
            ['statut' => StatutCommande::Livree],
        );

        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes?statut=en_attente')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $enAttente->id)
            ->assertJsonPath('data.0.statut', 'en_attente');
    }

    #[Test]
    public function le_filtre_q_numerique_cible_l_identifiant_de_commande(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = $this->produitDe($boutique);

        $cible = $this->commandeAvecLignes($this->client(), [[$produit, 1, 10000.0]]);
        $this->commandeAvecLignes($this->client(), [[$produit, 1, 10000.0]]);

        $this->connecte($vendeur);

        $this->getJson("/api/boutiques/moi/commandes?q={$cible->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $cible->id);
    }

    #[Test]
    public function le_filtre_q_textuel_cherche_dans_le_nom_du_client(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = $this->produitDe($boutique);

        $durand = $this->client(['nom' => 'Durand', 'prenom' => 'Camille']);
        $rakoto = $this->client(['nom' => 'Rakoto', 'prenom' => 'Naina']);

        $cible = $this->commandeAvecLignes($durand, [[$produit, 1, 10000.0]]);
        $this->commandeAvecLignes($rakoto, [[$produit, 1, 10000.0]]);

        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes?q=Durand')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $cible->id)
            ->assertJsonPath('data.0.client.nom', 'Durand');

        $this->getJson('/api/boutiques/moi/commandes?q=Camille')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $cible->id);

        $this->getJson('/api/boutiques/moi/commandes?q=Introuvable')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    #[Test]
    public function les_trois_tris_ordonnent_la_liste(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = $this->produitDe($boutique);
        $client = $this->client();

        $ancienneEtChere = $this->commandeAvecLignes(
            $client,
            [[$produit, 10, 50000.0]],
            ['date_commande' => now()->subDays(3)],
        );
        $recenteEtPetite = $this->commandeAvecLignes(
            $client,
            [[$produit, 1, 50000.0]],
            ['date_commande' => now()],
        );

        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes?tri=recent')
            ->assertOk()
            ->assertJsonPath('data.0.id', $recenteEtPetite->id)
            ->assertJsonPath('data.1.id', $ancienneEtChere->id);

        $this->getJson('/api/boutiques/moi/commandes?tri=ancien')
            ->assertOk()
            ->assertJsonPath('data.0.id', $ancienneEtChere->id)
            ->assertJsonPath('data.1.id', $recenteEtPetite->id);

        $this->getJson('/api/boutiques/moi/commandes?tri=montant_desc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $ancienneEtChere->id)
            ->assertJsonPath('data.0.montant_boutique', 500000)
            ->assertJsonPath('data.1.id', $recenteEtPetite->id)
            ->assertJsonPath('data.1.montant_boutique', 50000);
    }

    #[Test]
    public function un_tri_inconnu_est_refuse(): void
    {
        [$vendeur] = $this->vendeurAvecBoutique();
        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes?tri=montant_asc')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('tri');
    }

    #[Test]
    public function une_taille_de_page_hors_limites_est_refusee(): void
    {
        [$vendeur] = $this->vendeurAvecBoutique();
        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes?per_page=101')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('per_page');

        $this->getJson('/api/boutiques/moi/commandes?per_page=0')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('per_page');

        $this->getJson('/api/boutiques/moi/commandes?per_page=100')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 100);
    }

    #[Test]
    public function un_statut_inconnu_est_refuse(): void
    {
        [$vendeur] = $this->vendeurAvecBoutique();
        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes?statut=expedie_hier')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('statut');
    }

    #[Test]
    public function la_pagination_borne_la_liste(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = $this->produitDe($boutique);
        $client = $this->client();

        foreach (range(1, 3) as $index) {
            $this->commandeAvecLignes(
                $client,
                [[$produit, 1, 10000.0]],
                ['date_commande' => now()->subDays($index)],
            );
        }

        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes?per_page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.last_page', 2);

        $this->getJson('/api/boutiques/moi/commandes?per_page=2&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.current_page', 2);
    }

    #[Test]
    public function une_boutique_sans_commande_renvoie_une_liste_vide_paginee(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $this->produitDe($boutique);

        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('data', [])
            ->assertJsonStructure([
                'data',
                'links' => ['first', 'last', 'prev', 'next'],
                'meta' => ['current_page', 'from', 'last_page', 'per_page', 'to', 'total'],
            ])
            ->assertJsonPath('meta.total', 0);
    }

    #[Test]
    public function un_client_recoit_403(): void
    {
        $this->connecte($this->client());

        $this->getJson('/api/boutiques/moi/commandes')->assertForbidden();
    }

    #[Test]
    public function un_administrateur_recoit_403(): void
    {
        $this->connecte($this->administrateur());

        $this->getJson('/api/boutiques/moi/commandes')->assertForbidden();
    }

    #[Test]
    public function la_liste_exige_une_authentification(): void
    {
        $this->getJson('/api/boutiques/moi/commandes')->assertUnauthorized();
    }

    #[Test]
    public function un_vendeur_sans_boutique_recoit_404(): void
    {
        $this->connecte($this->vendeur());

        $this->getJson('/api/boutiques/moi/commandes')
            ->assertNotFound()
            ->assertJsonPath('message', __('errors.boutique_introuvable'));
    }

    #[Test]
    public function le_vendeur_concerne_consulte_le_detail_scope(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $produit = $this->produitDe($boutique);
        $client = $this->client(['nom' => 'Durand', 'prenom' => 'Camille']);

        $commande = $this->commandeAvecLignes($client, [[$produit, 2, 45000.0]]);

        $this->connecte($vendeur);

        $this->getJson("/api/boutiques/moi/commandes/{$commande->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $commande->id)
            ->assertJsonPath('data.client.nom', 'Durand')
            ->assertJsonPath('data.adresse_livraison', $commande->adresse_livraison)
            ->assertJsonPath('data.montant_boutique', 90000)
            ->assertJsonPath('data.articles_boutique', 2)
            ->assertJsonPath('data.lignes_count', 1)
            ->assertJsonPath('data.transitions_autorisees', ['confirmee', 'annulee'])
            ->assertJsonStructure([
                'data' => [
                    'id', 'date_commande', 'statut', 'transitions_autorisees', 'adresse_livraison',
                    'client' => ['id', 'nom', 'prenom'],
                    'lignes' => [['id', 'quantite', 'prix_unitaire', 'sous_total', 'produit' => ['id', 'nom']]],
                    'lignes_count', 'articles_boutique', 'montant_boutique', 'devise',
                    'livraison' => ['id', 'transporteur', 'date_envoi', 'date_livraison_estimee', 'statut_livraison'],
                ],
            ]);
    }

    #[Test]
    public function un_vendeur_non_concerne_recoit_403_sur_le_detail(): void
    {
        [$vendeurEtranger] = $this->vendeurAvecBoutique();

        $commande = $this->commandeAvecLignes(
            $this->client(),
            [[$this->produitDe(Boutique::factory()->create()), 1, 10000.0]],
        );

        $this->connecte($vendeurEtranger);

        $this->getJson("/api/boutiques/moi/commandes/{$commande->id}")->assertForbidden();
    }

    #[Test]
    public function une_commande_inexistante_renvoie_404(): void
    {
        [$vendeur] = $this->vendeurAvecBoutique();
        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes/999999')->assertNotFound();
    }

    #[Test]
    public function le_detail_exige_une_authentification(): void
    {
        $commande = $this->commandeAvecLignes(
            $this->client(),
            [[$this->produitDe(Boutique::factory()->create()), 1, 10000.0]],
        );

        $this->getJson("/api/boutiques/moi/commandes/{$commande->id}")->assertUnauthorized();
    }

    #[Test]
    public function la_liste_ne_declenche_aucune_requete_n_plus_1(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $client = $this->client();

        foreach (range(1, 2) as $index) {
            $this->commandeAvecLignes($client, [[$this->produitDe($boutique), $index, 10000.0]]);
        }

        $this->connecte($vendeur);

        $this->getJson('/api/boutiques/moi/commandes')->assertOk();

        $requetesPourDeuxCommandes = $this->compterRequetes('/api/boutiques/moi/commandes');

        foreach (range(3, 8) as $index) {
            $this->commandeAvecLignes($client, [[$this->produitDe($boutique), 1, 10000.0]]);
        }

        $requetesPourHuitCommandes = $this->compterRequetes('/api/boutiques/moi/commandes');

        $this->assertSame(
            $requetesPourDeuxCommandes,
            $requetesPourHuitCommandes,
            'Le nombre de requêtes doit rester constant quel que soit le nombre de commandes (aucun N+1).',
        );
    }

    private function compterRequetes(string $url): int
    {
        DB::flushQueryLog();
        DB::enableQueryLog();

        $this->getJson($url)->assertOk();

        $total = count(DB::getQueryLog());

        DB::disableQueryLog();
        DB::flushQueryLog();

        return $total;
    }

    private function produitDe(Boutique $boutique): Produit
    {
        return Produit::factory()->create(['boutique_id' => $boutique->id]);
    }

    private function commandeAvecLignes(Utilisateur $client, array $lignes, array $attributs = []): Commande
    {
        $commande = Commande::factory()->create($attributs + [
            'client_id' => $client->id,
            'statut' => StatutCommande::EnAttente,
        ]);

        foreach ($lignes as [$produit, $quantite, $prixUnitaire]) {
            LigneCommande::factory()->create([
                'commande_id' => $commande->id,
                'produit_id' => $produit->id,
                'quantite' => $quantite,
                'prix_unitaire' => $prixUnitaire,
            ]);
        }

        Livraison::factory()->create(['commande_id' => $commande->id]);

        return $commande;
    }
}
