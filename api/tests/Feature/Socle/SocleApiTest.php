<?php

declare(strict_types=1);

namespace Tests\Feature\Socle;

use App\Enums\Role;
use App\Enums\StatutCommande;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class SocleApiTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function une_route_protegee_renvoie_401_sans_token(): void
    {
        $this->getJson('/api/auth/me')
            ->assertUnauthorized()
            ->assertJsonStructure(['message']);
    }

    #[Test]
    public function une_route_inexistante_renvoie_un_404_json_sans_fuite_interne(): void
    {
        $reponse = $this->getJson('/api/route-qui-nexiste-pas')->assertNotFound();

        $this->assertSame(__('errors.ressource_introuvable'), $reponse->json('message'));
        $this->assertArrayNotHasKey('exception', $reponse->json());
        $this->assertArrayNotHasKey('trace', $reponse->json());
    }

    #[Test]
    public function un_modele_introuvable_ne_divulgue_pas_le_nom_de_la_classe(): void
    {
        $reponse = $this->getJson('/api/produits/999999')->assertNotFound();

        $this->assertSame(__('errors.ressource_introuvable'), $reponse->json('message'));
        $this->assertStringNotContainsString('Produit', (string) $reponse->json('message'));
    }

    #[Test]
    public function le_middleware_de_role_refuse_un_role_non_autorise(): void
    {
        $this->connecte($this->client());

        $this->postJson('/api/produits', [])
            ->assertForbidden()
            ->assertJsonPath('message', __('errors.acces_refuse'));
    }

    #[Test]
    public function le_middleware_de_role_laisse_passer_le_bon_role(): void
    {
        $this->connecte($this->vendeur());

        $this->postJson('/api/produits', [])->assertUnprocessable();
    }

    #[Test]
    public function la_langue_de_reponse_suit_l_entete_accept_language(): void
    {
        $enFrancais = $this->getJson('/api/produits/999999', ['Accept-Language' => 'fr']);
        $enAnglais = $this->getJson('/api/produits/999999', ['Accept-Language' => 'en']);

        $this->assertSame('La ressource demandée n\'existe pas.', $enFrancais->json('message'));
        $this->assertSame('The requested resource does not exist.', $enAnglais->json('message'));
    }

    #[Test]
    public function une_langue_non_supportee_retombe_sur_la_langue_par_defaut(): void
    {
        $this->getJson('/api/produits/999999', ['Accept-Language' => 'de'])
            ->assertJsonPath('message', 'La ressource demandée n\'existe pas.');
    }

    #[Test]
    public function le_mot_de_passe_est_hashe_et_jamais_serialise(): void
    {
        $utilisateur = Utilisateur::factory()->create(['mot_de_passe' => 'secret-en-clair']);

        $this->assertNotSame('secret-en-clair', $utilisateur->mot_de_passe);
        $this->assertArrayNotHasKey('mot_de_passe', $utilisateur->toArray());
        $this->assertSame($utilisateur->mot_de_passe, $utilisateur->getAuthPassword());
        $this->assertSame('mot_de_passe', $utilisateur->getAuthPasswordName());
    }

    #[Test]
    public function les_transitions_de_statut_de_commande_sont_bornees(): void
    {
        $this->assertTrue(StatutCommande::EnAttente->canTransitionTo(StatutCommande::Confirmee));
        $this->assertTrue(StatutCommande::EnAttente->canTransitionTo(StatutCommande::Annulee));
        $this->assertFalse(StatutCommande::Livree->canTransitionTo(StatutCommande::EnAttente));
        $this->assertFalse(StatutCommande::Annulee->canTransitionTo(StatutCommande::Confirmee));
        $this->assertSame([], StatutCommande::Livree->allowedTransitions());
    }

    #[Test]
    public function un_administrateur_ne_peut_pas_etre_cree_par_auto_attribution(): void
    {
        $this->assertNotContains(Role::Administrateur->value, Role::selfAssignableValues());
    }

    #[Test]
    public function les_policies_sont_des_predicats_purs(): void
    {
        $administrateur = $this->administrateur();

        $this->assertIsBool(Gate::forUser($administrateur)->allows('update', $administrateur));
        $this->assertIsBool(Gate::forUser($administrateur)->allows('update', $this->client()));
    }

    #[Test]
    public function les_traductions_fr_et_en_couvrent_les_memes_cles(): void
    {
        foreach (['errors', 'messages'] as $fichier) {
            $fr = require base_path("lang/fr/{$fichier}.php");
            $en = require base_path("lang/en/{$fichier}.php");

            $this->assertSame(
                array_keys($fr),
                array_keys($en),
                "Les clés de lang/fr/{$fichier}.php et lang/en/{$fichier}.php diffèrent.",
            );
        }
    }
}
