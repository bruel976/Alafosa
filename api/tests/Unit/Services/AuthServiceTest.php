<?php

declare(strict_types=1);

namespace Tests\Unit\Services;

use App\Enums\Role;
use App\Exceptions\CompteDesactiveException;
use App\Models\Boutique;
use App\Services\AuthService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AuthServiceTest extends TestCase
{
    use RefreshDatabase;

    private AuthService $authService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->authService = $this->app->make(AuthService::class);
    }

    #[Test]
    public function inscrire_cree_un_client_sans_boutique(): void
    {
        $resultat = $this->authService->inscrire([
            'nom' => 'Rakoto',
            'prenom' => 'Fara',
            'email' => 'fara.unit@example.com',
            'mot_de_passe' => 'MotDePasse123',
            'role' => Role::Client->value,
            'adresse_livraison' => 'Antananarivo',
        ]);

        $utilisateur = $resultat['utilisateur'];

        $this->assertSame(Role::Client, $utilisateur->role);
        $this->assertTrue($utilisateur->actif);
        $this->assertNotEmpty($resultat['token']);
        $this->assertNull($utilisateur->boutique);
        $this->assertTrue(Hash::check('MotDePasse123', $utilisateur->mot_de_passe));
    }

    #[Test]
    public function inscrire_cree_un_vendeur_avec_sa_boutique(): void
    {
        $resultat = $this->authService->inscrire([
            'nom' => 'Andriamanana',
            'prenom' => 'Tojo',
            'email' => 'tojo.unit@example.com',
            'mot_de_passe' => 'MotDePasse123',
            'role' => Role::Vendeur->value,
            'nom_boutique' => 'Artisanat de Tojo',
            'description_boutique' => 'Objets en bois.',
        ]);

        $utilisateur = $resultat['utilisateur'];

        $this->assertSame(Role::Vendeur, $utilisateur->role);
        $this->assertInstanceOf(Boutique::class, $utilisateur->boutique);
        $this->assertSame('Artisanat de Tojo', $utilisateur->boutique->nom_boutique);
        $this->assertSame($utilisateur->id, $utilisateur->boutique->vendeur_id);
    }

    #[Test]
    public function connecter_leve_une_exception_de_validation_si_le_mot_de_passe_est_incorrect(): void
    {
        $utilisateur = $this->client(['email' => 'connexion.unit@example.com']);

        $this->expectException(ValidationException::class);

        $this->authService->connecter([
            'email' => $utilisateur->email,
            'mot_de_passe' => 'mauvais-mot-de-passe',
        ]);
    }

    #[Test]
    public function connecter_leve_une_exception_si_le_compte_est_desactive(): void
    {
        $utilisateur = $this->client([
            'email' => 'desactive.unit@example.com',
            'actif' => false,
        ]);

        $this->expectException(CompteDesactiveException::class);

        $this->authService->connecter([
            'email' => $utilisateur->email,
            'mot_de_passe' => self::MOT_DE_PASSE,
        ]);
    }

    #[Test]
    public function connecter_retourne_un_token_pour_des_identifiants_valides(): void
    {
        $utilisateur = $this->client(['email' => 'valide.unit@example.com']);

        $resultat = $this->authService->connecter([
            'email' => $utilisateur->email,
            'mot_de_passe' => self::MOT_DE_PASSE,
        ]);

        $this->assertSame($utilisateur->id, $resultat['utilisateur']->id);
        $this->assertNotEmpty($resultat['token']);
    }

    #[Test]
    public function deconnecter_supprime_le_token_courant(): void
    {
        $utilisateur = $this->client();
        $utilisateur->createToken('api');
        $accessToken = $utilisateur->tokens()->first();
        $utilisateur->withAccessToken($accessToken);

        $this->authService->deconnecter($utilisateur);

        $this->assertDatabaseMissing('personal_access_tokens', [
            'id' => $accessToken->id,
        ]);
    }
}
