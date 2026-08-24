<?php

declare(strict_types=1);

namespace Tests\Feature\Boutique;

use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class BoutiqueVendeurTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function un_vendeur_modifie_sa_propre_boutique(): void
    {
        [$vendeur, $boutique] = $this->vendeurAvecBoutique(['nom_boutique' => 'Ancien nom']);
        $this->connecte($vendeur);

        $reponse = $this->putJson('/api/boutiques/moi', [
            'nom_boutique' => 'Nouveau nom',
            'description' => 'Nouvelle description',
        ]);

        $reponse->assertOk()
            ->assertJsonPath('message', __('messages.boutique_mise_a_jour'))
            ->assertJsonPath('data.nom_boutique', 'Nouveau nom')
            ->assertJsonPath('data.description', 'Nouvelle description');

        $this->assertDatabaseHas('boutiques', [
            'id' => $boutique->id,
            'nom_boutique' => 'Nouveau nom',
        ]);
    }

    #[Test]
    public function un_client_recoit_403(): void
    {
        $client = $this->client();
        $this->connecte($client);

        $reponse = $this->putJson('/api/boutiques/moi', ['nom_boutique' => 'Peu importe']);

        $reponse->assertForbidden();
    }

    #[Test]
    public function un_administrateur_recoit_403(): void
    {
        $administrateur = $this->administrateur();
        $this->connecte($administrateur);

        $reponse = $this->putJson('/api/boutiques/moi', ['nom_boutique' => 'Peu importe']);

        $reponse->assertForbidden();
    }

    #[Test]
    public function un_vendeur_ne_modifie_jamais_la_boutique_dun_autre(): void
    {
        [, $boutiqueDuPremier] = $this->vendeurAvecBoutique(['nom_boutique' => 'Boutique du premier']);
        [$second, $boutiqueDuSecond] = $this->vendeurAvecBoutique(['nom_boutique' => 'Boutique du second']);
        $this->connecte($second);

        $reponse = $this->putJson('/api/boutiques/moi', ['nom_boutique' => 'Renommee par le second']);

        $reponse->assertOk()->assertJsonPath('data.id', $boutiqueDuSecond->id);

        $this->assertDatabaseHas('boutiques', [
            'id' => $boutiqueDuSecond->id,
            'nom_boutique' => 'Renommee par le second',
        ]);
        $this->assertDatabaseHas('boutiques', [
            'id' => $boutiqueDuPremier->id,
            'nom_boutique' => 'Boutique du premier',
        ]);
    }

    #[Test]
    public function un_nom_de_boutique_vide_est_refuse(): void
    {
        [$vendeur] = $this->vendeurAvecBoutique();
        $this->connecte($vendeur);

        $reponse = $this->putJson('/api/boutiques/moi', ['nom_boutique' => '']);

        $reponse->assertUnprocessable()->assertJsonValidationErrors('nom_boutique');
    }

    #[Test]
    public function un_vendeur_sans_boutique_recoit_404(): void
    {
        $vendeur = $this->vendeur();
        $this->connecte($vendeur);

        $reponse = $this->putJson('/api/boutiques/moi', ['nom_boutique' => 'Peu importe']);

        $reponse->assertNotFound()
            ->assertJsonPath('message', __('errors.boutique_introuvable'));
    }
}
