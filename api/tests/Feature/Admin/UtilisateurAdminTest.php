<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class UtilisateurAdminTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function un_administrateur_peut_lister_les_utilisateurs_avec_pagination(): void
    {
        Utilisateur::factory()->count(3)->client()->create();
        $this->connecte($this->administrateur());

        $reponse = $this->getJson('/api/admin/utilisateurs');

        $reponse->assertOk();
        $reponse->assertJsonStructure(['data', 'links', 'meta']);
    }

    #[Test]
    public function la_liste_peut_etre_filtree_par_role(): void
    {
        Utilisateur::factory()->count(2)->client()->create();
        Utilisateur::factory()->count(2)->vendeur()->create();
        $this->connecte($this->administrateur());

        $reponse = $this->getJson('/api/admin/utilisateurs?role=vendeur');

        $reponse->assertOk();
        collect($reponse->json('data'))->each(
            fn (array $utilisateur) => $this->assertSame('vendeur', $utilisateur['role']),
        );
        $this->assertSame(2, $reponse->json('meta.total'));
    }

    #[Test]
    public function la_liste_peut_etre_filtree_par_statut_actif(): void
    {
        Utilisateur::factory()->count(2)->client()->create(['actif' => true]);
        Utilisateur::factory()->count(2)->client()->inactif()->create();
        $this->connecte($this->administrateur());

        $reponse = $this->getJson('/api/admin/utilisateurs?actif=0');

        $reponse->assertOk();
        collect($reponse->json('data'))->each(
            fn (array $utilisateur) => $this->assertFalse($utilisateur['actif']),
        );
    }

    #[Test]
    public function la_liste_peut_etre_filtree_par_mot_cle(): void
    {
        Utilisateur::factory()->client()->create([
            'nom' => 'Razafy',
            'prenom' => 'Hery',
            'email' => 'hery.razafy@example.com',
        ]);
        Utilisateur::factory()->client()->create([
            'nom' => 'Randria',
            'prenom' => 'Nina',
            'email' => 'nina.randria@example.com',
        ]);
        $this->connecte($this->administrateur());

        $reponse = $this->getJson('/api/admin/utilisateurs?q=Razafy');

        $reponse->assertOk();
        $donnees = $reponse->json('data');
        $this->assertCount(1, $donnees);
        $this->assertSame('Razafy', $donnees[0]['nom']);
    }

    #[Test]
    public function per_page_superieur_a_100_est_refuse(): void
    {
        $this->connecte($this->administrateur());

        $this->getJson('/api/admin/utilisateurs?per_page=101')->assertUnprocessable();
    }

    #[Test]
    public function le_mot_de_passe_n_apparait_jamais_dans_la_reponse(): void
    {
        $this->client();
        $this->connecte($this->administrateur());

        $reponse = $this->getJson('/api/admin/utilisateurs');

        $reponse->assertOk();
        $this->assertStringNotContainsString('mot_de_passe', $reponse->getContent());
    }

    #[Test]
    public function un_client_ne_peut_pas_acceder_a_la_liste_des_utilisateurs(): void
    {
        $this->connecte($this->client());

        $this->getJson('/api/admin/utilisateurs')->assertForbidden();
    }

    #[Test]
    public function un_vendeur_ne_peut_pas_acceder_a_la_liste_des_utilisateurs(): void
    {
        $this->connecte($this->vendeur());

        $this->getJson('/api/admin/utilisateurs')->assertForbidden();
    }

    #[Test]
    public function un_utilisateur_non_authentifie_ne_peut_pas_lister_les_utilisateurs(): void
    {
        $this->getJson('/api/admin/utilisateurs')->assertUnauthorized();
    }

    #[Test]
    public function un_administrateur_peut_changer_le_role_d_un_utilisateur(): void
    {
        $cible = $this->client();
        $this->connecte($this->administrateur());

        $reponse = $this->patchJson("/api/admin/utilisateurs/{$cible->id}", ['role' => 'vendeur']);

        $reponse->assertOk();
        $reponse->assertJsonPath('data.role', 'vendeur');
        $this->assertDatabaseHas('utilisateurs', ['id' => $cible->id, 'role' => 'vendeur']);
    }

    #[Test]
    public function desactiver_un_compte_supprime_ses_tokens_sanctum(): void
    {
        $cible = $this->client();
        $token = $cible->createToken('api');
        $this->connecte($this->administrateur());

        $reponse = $this->patchJson("/api/admin/utilisateurs/{$cible->id}", ['actif' => false]);

        $reponse->assertOk();
        $this->assertDatabaseHas('utilisateurs', ['id' => $cible->id, 'actif' => false]);
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $token->accessToken->id]);
    }

    #[Test]
    public function un_administrateur_ne_peut_pas_se_modifier_lui_meme(): void
    {
        $admin = $this->administrateur();
        $this->connecte($admin);

        $reponse = $this->patchJson("/api/admin/utilisateurs/{$admin->id}", ['actif' => false]);

        $reponse->assertStatus(409);
    }

    #[Test]
    public function un_role_invalide_est_refuse(): void
    {
        $cible = $this->client();
        $this->connecte($this->administrateur());

        $reponse = $this->patchJson("/api/admin/utilisateurs/{$cible->id}", ['role' => 'super-admin']);

        $reponse->assertUnprocessable();
        $reponse->assertJsonValidationErrors(['role']);
    }

    #[Test]
    public function modifier_un_utilisateur_inexistant_renvoie_404(): void
    {
        $this->connecte($this->administrateur());

        $reponse = $this->patchJson('/api/admin/utilisateurs/999999', ['actif' => false]);

        $reponse->assertNotFound();
    }

    #[Test]
    public function passer_un_vendeur_en_client_conserve_sa_boutique(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $this->connecte($this->administrateur());

        $reponse = $this->patchJson("/api/admin/utilisateurs/{$vendeur->id}", ['role' => 'client']);

        $reponse->assertOk();
        $this->assertDatabaseHas('boutiques', ['id' => $boutique->id, 'vendeur_id' => $vendeur->id]);
    }
}
