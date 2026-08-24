<?php

declare(strict_types=1);

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class LoginTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function un_utilisateur_peut_se_connecter_avec_les_bons_identifiants(): void
    {
        $utilisateur = $this->client(['email' => 'client.connexion@example.com']);

        $reponse = $this->postJson('/api/auth/login', [
            'email' => $utilisateur->email,
            'mot_de_passe' => self::MOT_DE_PASSE,
        ]);

        $reponse->assertOk();
        $reponse->assertJsonStructure(['message', 'utilisateur', 'token']);
        $reponse->assertJsonPath('utilisateur.email', $utilisateur->email);
        $reponse->assertJsonMissingPath('utilisateur.mot_de_passe');
    }

    #[Test]
    public function la_connexion_echoue_avec_un_mot_de_passe_incorrect(): void
    {
        $utilisateur = $this->client(['email' => 'client.mauvais.mdp@example.com']);

        $reponse = $this->postJson('/api/auth/login', [
            'email' => $utilisateur->email,
            'mot_de_passe' => 'un-mot-de-passe-errone',
        ]);

        $reponse->assertUnprocessable();
        $reponse->assertJsonValidationErrors(['email']);
    }

    #[Test]
    public function la_connexion_echoue_pour_un_email_inconnu(): void
    {
        $reponse = $this->postJson('/api/auth/login', [
            'email' => 'inconnu@example.com',
            'mot_de_passe' => 'peu-importe-123',
        ]);

        $reponse->assertUnprocessable();
        $reponse->assertJsonValidationErrors(['email']);
    }

    #[Test]
    public function la_connexion_est_refusee_pour_un_compte_desactive(): void
    {
        $utilisateur = $this->client(['email' => 'client.desactive@example.com', 'actif' => false]);

        $reponse = $this->postJson('/api/auth/login', [
            'email' => $utilisateur->email,
            'mot_de_passe' => self::MOT_DE_PASSE,
        ]);

        $reponse->assertForbidden();
        $reponse->assertJsonPath('message', __('errors.compte_desactive'));
    }
}
