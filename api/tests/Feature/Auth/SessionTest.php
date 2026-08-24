<?php

declare(strict_types=1);

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class SessionTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function une_route_protegee_refuse_une_requete_sans_token(): void
    {
        $reponse = $this->getJson('/api/auth/me');

        $reponse->assertUnauthorized();
    }

    #[Test]
    public function une_route_protegee_refuse_un_token_invalide(): void
    {
        $reponse = $this->withHeader('Authorization', 'Bearer token-invalide')
            ->getJson('/api/auth/me');

        $reponse->assertUnauthorized();
    }

    #[Test]
    public function me_renvoie_l_utilisateur_connecte(): void
    {
        $utilisateur = $this->connecte($this->client());

        $reponse = $this->getJson('/api/auth/me');

        $reponse->assertOk();
        $reponse->assertJsonPath('utilisateur.id', $utilisateur->id);
        $reponse->assertJsonPath('utilisateur.email', $utilisateur->email);
        $reponse->assertJsonMissingPath('utilisateur.mot_de_passe');
    }

    #[Test]
    public function me_charge_la_boutique_pour_un_vendeur(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();
        $this->connecte($vendeur);

        $reponse = $this->getJson('/api/auth/me');

        $reponse->assertOk();
        $reponse->assertJsonPath('utilisateur.boutique.id', $boutique->id);
    }

    #[Test]
    public function logout_invalide_effectivement_le_token_courant(): void
    {
        $utilisateur = $this->client();
        $token = $utilisateur->createToken('api')->plainTextToken;

        $reponseLogout = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/auth/logout');

        $reponseLogout->assertOk();
        $reponseLogout->assertJsonPath('message', __('messages.deconnexion_reussie'));

        Auth::forgetGuards();

        $reponseMe = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/auth/me');

        $reponseMe->assertUnauthorized();
    }
}
