<?php

declare(strict_types=1);

namespace Tests\Feature\Auth;

use App\Enums\Role;
use App\Models\Boutique;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class RegisterTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function un_client_peut_s_inscrire(): void
    {
        $reponse = $this->postJson('/api/auth/register', [
            'nom' => 'Rakoto',
            'prenom' => 'Fara',
            'email' => 'fara.rakoto@example.com',
            'mot_de_passe' => 'MotDePasse123',
            'mot_de_passe_confirmation' => 'MotDePasse123',
            'role' => Role::Client->value,
            'adresse_livraison' => 'Lot II M 12, Antananarivo',
        ]);

        $reponse->assertCreated();
        $reponse->assertJsonStructure(['message', 'utilisateur', 'token']);
        $reponse->assertJsonPath('utilisateur.email', 'fara.rakoto@example.com');
        $reponse->assertJsonPath('utilisateur.role', 'client');
        $reponse->assertJsonMissingPath('utilisateur.mot_de_passe');
        $reponse->assertJsonPath('utilisateur.boutique', null);

        $this->assertDatabaseHas('utilisateurs', [
            'email' => 'fara.rakoto@example.com',
            'role' => 'client',
        ]);

        $utilisateur = Utilisateur::where('email', 'fara.rakoto@example.com')->firstOrFail();
        $this->assertTrue($utilisateur->actif);
        $this->assertNotNull($utilisateur->date_inscription);
        $this->assertNotSame('MotDePasse123', $utilisateur->mot_de_passe);
    }

    #[Test]
    public function un_vendeur_peut_s_inscrire_et_sa_boutique_est_creee(): void
    {
        $reponse = $this->postJson('/api/auth/register', [
            'nom' => 'Andriamanana',
            'prenom' => 'Tojo',
            'email' => 'tojo.andriamanana@example.com',
            'mot_de_passe' => 'MotDePasse123',
            'mot_de_passe_confirmation' => 'MotDePasse123',
            'role' => Role::Vendeur->value,
            'nom_boutique' => 'Artisanat de Tojo',
            'description_boutique' => 'Vannerie et objets en bois.',
        ]);

        $reponse->assertCreated();
        $reponse->assertJsonPath('utilisateur.role', 'vendeur');
        $reponse->assertJsonPath('utilisateur.boutique.nom_boutique', 'Artisanat de Tojo');

        $utilisateur = Utilisateur::where('email', 'tojo.andriamanana@example.com')->firstOrFail();

        $this->assertDatabaseHas('boutiques', [
            'vendeur_id' => $utilisateur->id,
            'nom_boutique' => 'Artisanat de Tojo',
        ]);

        $this->assertInstanceOf(Boutique::class, $utilisateur->boutique);
    }

    #[Test]
    public function l_inscription_echoue_si_l_email_est_deja_utilise(): void
    {
        $existant = $this->client();

        $reponse = $this->postJson('/api/auth/register', [
            'nom' => 'Rakoto',
            'prenom' => 'Fara',
            'email' => $existant->email,
            'mot_de_passe' => 'MotDePasse123',
            'mot_de_passe_confirmation' => 'MotDePasse123',
            'role' => Role::Client->value,
        ]);

        $reponse->assertUnprocessable();
        $reponse->assertJsonValidationErrors(['email']);
    }

    #[Test]
    public function l_inscription_refuse_le_role_administrateur(): void
    {
        $reponse = $this->postJson('/api/auth/register', [
            'nom' => 'Rakoto',
            'prenom' => 'Fara',
            'email' => 'admin.tentative@example.com',
            'mot_de_passe' => 'MotDePasse123',
            'mot_de_passe_confirmation' => 'MotDePasse123',
            'role' => Role::Administrateur->value,
        ]);

        $reponse->assertUnprocessable();
        $reponse->assertJsonValidationErrors(['role']);

        $this->assertDatabaseMissing('utilisateurs', [
            'email' => 'admin.tentative@example.com',
        ]);
    }

    #[Test]
    public function l_inscription_d_un_vendeur_exige_le_nom_de_la_boutique(): void
    {
        $reponse = $this->postJson('/api/auth/register', [
            'nom' => 'Andriamanana',
            'prenom' => 'Tojo',
            'email' => 'tojo.sans.boutique@example.com',
            'mot_de_passe' => 'MotDePasse123',
            'mot_de_passe_confirmation' => 'MotDePasse123',
            'role' => Role::Vendeur->value,
        ]);

        $reponse->assertUnprocessable();
        $reponse->assertJsonValidationErrors(['nom_boutique']);

        $this->assertDatabaseMissing('utilisateurs', [
            'email' => 'tojo.sans.boutique@example.com',
        ]);
    }
}
