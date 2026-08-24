<?php

declare(strict_types=1);

namespace Tests\Unit\Services;

use App\Enums\StatutCommande;
use App\Models\Boutique;
use App\Models\Commande;
use App\Models\LigneCommande;
use App\Models\Livraison;
use App\Models\Produit;
use App\Models\Utilisateur;
use App\Services\CommandeBoutiqueService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class CommandeBoutiqueServiceTest extends TestCase
{
    use RefreshDatabase;

    private CommandeBoutiqueService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->service = new CommandeBoutiqueService;
    }

    #[Test]
    public function lister_ne_retourne_que_les_commandes_contenant_un_produit_de_la_boutique(): void
    {
        $boutique = Boutique::factory()->create();
        $autreBoutique = Boutique::factory()->create();

        $sienne = $this->commande([[$this->produitDe($boutique), 1, 10000.0]]);
        $this->commande([[$this->produitDe($autreBoutique), 1, 10000.0]]);

        $resultat = $this->service->lister($boutique);

        $this->assertSame(1, $resultat->total());
        $this->assertSame($sienne->id, $resultat->items()[0]->id);
    }

    #[Test]
    public function lister_ne_charge_que_les_lignes_de_la_boutique(): void
    {
        $boutique = Boutique::factory()->create();
        $sien = $this->produitDe($boutique);
        $concurrent = $this->produitDe(Boutique::factory()->create());

        $this->commande([[$sien, 2, 30000.0], [$concurrent, 4, 100000.0]], ['montant_total' => 490000]);

        $commande = $this->service->lister($boutique)->items()[0];

        $this->assertTrue($commande->relationLoaded('lignes'));
        $this->assertTrue($commande->relationLoaded('client'));
        $this->assertTrue($commande->relationLoaded('livraison'));
        $this->assertCount(1, $commande->lignes);
        $this->assertSame($sien->id, $commande->lignes->first()->produit_id);
        $this->assertTrue($commande->lignes->first()->relationLoaded('produit'));
        $this->assertTrue($commande->lignes->first()->produit->relationLoaded('categorie'));
    }

    #[Test]
    public function lister_trie_par_defaut_du_plus_recent_au_plus_ancien(): void
    {
        $boutique = Boutique::factory()->create();
        $produit = $this->produitDe($boutique);

        $ancienne = $this->commande([[$produit, 1, 10000.0]], ['date_commande' => now()->subDays(4)]);
        $recente = $this->commande([[$produit, 1, 10000.0]], ['date_commande' => now()]);

        $items = $this->service->lister($boutique)->items();

        $this->assertSame($recente->id, $items[0]->id);
        $this->assertSame($ancienne->id, $items[1]->id);
    }

    #[Test]
    public function lister_trie_du_plus_ancien_au_plus_recent(): void
    {
        $boutique = Boutique::factory()->create();
        $produit = $this->produitDe($boutique);

        $ancienne = $this->commande([[$produit, 1, 10000.0]], ['date_commande' => now()->subDays(4)]);
        $recente = $this->commande([[$produit, 1, 10000.0]], ['date_commande' => now()]);

        $items = $this->service->lister($boutique, ['tri' => 'ancien'])->items();

        $this->assertSame($ancienne->id, $items[0]->id);
        $this->assertSame($recente->id, $items[1]->id);
    }

    #[Test]
    public function lister_trie_par_montant_de_la_boutique_et_ignore_la_part_des_concurrents(): void
    {
        $boutique = Boutique::factory()->create();
        $sien = $this->produitDe($boutique);
        $concurrent = $this->produitDe(Boutique::factory()->create());

        $petite = $this->commande([[$sien, 1, 10000.0], [$concurrent, 100, 50000.0]]);
        $grosse = $this->commande([[$sien, 5, 10000.0]]);

        $items = $this->service->lister($boutique, ['tri' => 'montant_desc'])->items();

        $this->assertSame($grosse->id, $items[0]->id);
        $this->assertSame($petite->id, $items[1]->id);
    }

    #[Test]
    public function lister_filtre_par_statut(): void
    {
        $boutique = Boutique::factory()->create();
        $produit = $this->produitDe($boutique);

        $this->commande([[$produit, 1, 10000.0]]);
        $livree = $this->commande([[$produit, 1, 10000.0]], ['statut' => StatutCommande::Livree]);

        $resultat = $this->service->lister($boutique, ['statut' => StatutCommande::Livree]);

        $this->assertSame(1, $resultat->total());
        $this->assertSame($livree->id, $resultat->items()[0]->id);
    }

    #[Test]
    public function lister_filtre_par_identifiant_quand_q_est_numerique(): void
    {
        $boutique = Boutique::factory()->create();
        $produit = $this->produitDe($boutique);

        $cible = $this->commande([[$produit, 1, 10000.0]]);
        $this->commande([[$produit, 1, 10000.0]]);

        $resultat = $this->service->lister($boutique, ['q' => (string) $cible->id]);

        $this->assertSame(1, $resultat->total());
        $this->assertSame($cible->id, $resultat->items()[0]->id);
    }

    #[Test]
    public function lister_filtre_sur_le_nom_du_client_quand_q_est_textuel(): void
    {
        $boutique = Boutique::factory()->create();
        $produit = $this->produitDe($boutique);

        $durand = Utilisateur::factory()->client()->create(['nom' => 'Durand', 'prenom' => 'Camille']);
        $rakoto = Utilisateur::factory()->client()->create(['nom' => 'Rakoto', 'prenom' => 'Naina']);

        $cible = $this->commande([[$produit, 1, 10000.0]], ['client_id' => $durand->id]);
        $this->commande([[$produit, 1, 10000.0]], ['client_id' => $rakoto->id]);

        $this->assertSame($cible->id, $this->service->lister($boutique, ['q' => 'Durand'])->items()[0]->id);
        $this->assertSame($cible->id, $this->service->lister($boutique, ['q' => 'Camille'])->items()[0]->id);
        $this->assertSame(0, $this->service->lister($boutique, ['q' => 'Personne'])->total());
    }

    #[Test]
    public function lister_borne_la_taille_de_page(): void
    {
        $boutique = Boutique::factory()->create();
        $produit = $this->produitDe($boutique);

        $this->commande([[$produit, 1, 10000.0]]);
        $this->commande([[$produit, 1, 10000.0]]);
        $this->commande([[$produit, 1, 10000.0]]);

        $this->assertSame(20, $this->service->lister($boutique)->perPage());
        $this->assertSame(2, $this->service->lister($boutique, ['per_page' => 2])->perPage());
        $this->assertCount(2, $this->service->lister($boutique, ['per_page' => 2])->items());

        $this->assertSame(100, $this->service->lister($boutique, ['per_page' => 1000])->perPage());
        $this->assertSame(20, $this->service->lister($boutique, ['per_page' => 0])->perPage());
    }

    #[Test]
    public function charger_detail_scope_les_lignes_a_la_boutique(): void
    {
        $boutique = Boutique::factory()->create();
        $sien = $this->produitDe($boutique);
        $concurrent = $this->produitDe(Boutique::factory()->create());

        $commande = $this->commande([[$sien, 3, 20000.0], [$concurrent, 2, 80000.0]]);

        $charge = $this->service->chargerDetail($boutique, $commande);

        $this->assertCount(1, $charge->lignes);
        $this->assertSame($sien->id, $charge->lignes->first()->produit_id);
        $this->assertTrue($charge->lignes->first()->produit->relationLoaded('categorie'));
        $this->assertTrue($charge->relationLoaded('client'));
        $this->assertTrue($charge->relationLoaded('livraison'));
    }

    private function produitDe(Boutique $boutique): Produit
    {
        return Produit::factory()->create(['boutique_id' => $boutique->id]);
    }

    private function commande(array $lignes, array $attributs = []): Commande
    {
        $commande = Commande::factory()->create($attributs + ['statut' => StatutCommande::EnAttente]);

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
