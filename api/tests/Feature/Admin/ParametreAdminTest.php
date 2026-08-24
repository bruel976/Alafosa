<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use Database\Seeders\ParametreSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class ParametreAdminTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function un_administrateur_peut_lire_les_parametres_sous_forme_cle_valeur(): void
    {
        $this->seed(ParametreSeeder::class);
        $this->connecte($this->administrateur());

        $reponse = $this->getJson('/api/admin/parametres');

        $reponse->assertOk();
        $reponse->assertJsonPath('data.nom_site', 'ArtisanMada');
        $reponse->assertJsonPath('data.devise_reference', 'MGA');
        $this->assertIsArray($reponse->json('data'));
    }

    #[Test]
    public function un_administrateur_peut_mettre_a_jour_les_parametres(): void
    {
        $this->seed(ParametreSeeder::class);
        $this->connecte($this->administrateur());

        $reponse = $this->putJson('/api/admin/parametres', [
            'parametres' => [
                'nom_site' => 'Alafosa',
                'frais_livraison' => '20000',
            ],
        ]);

        $reponse->assertOk();
        $reponse->assertJsonPath('data.nom_site', 'Alafosa');
        $reponse->assertJsonPath('data.frais_livraison', '20000');
        $this->assertDatabaseHas('parametres', ['cle' => 'nom_site', 'valeur' => 'Alafosa']);
        $this->assertDatabaseHas('parametres', ['cle' => 'frais_livraison', 'valeur' => '20000']);
    }

    #[Test]
    public function une_cle_non_autorisee_est_refusee(): void
    {
        $this->connecte($this->administrateur());

        $reponse = $this->putJson('/api/admin/parametres', [
            'parametres' => ['cle_inconnue' => 'valeur'],
        ]);

        $reponse->assertUnprocessable();
    }

    #[Test]
    public function un_email_de_contact_invalide_est_refuse(): void
    {
        $this->connecte($this->administrateur());

        $reponse = $this->putJson('/api/admin/parametres', [
            'parametres' => ['email_contact' => 'pas-un-email'],
        ]);

        $reponse->assertUnprocessable();
    }

    #[Test]
    public function des_frais_de_livraison_negatifs_sont_refuses(): void
    {
        $this->connecte($this->administrateur());

        $reponse = $this->putJson('/api/admin/parametres', [
            'parametres' => ['frais_livraison' => '-100'],
        ]);

        $reponse->assertUnprocessable();
    }

    #[Test]
    public function un_non_administrateur_ne_peut_pas_lire_les_parametres(): void
    {
        $this->connecte($this->client());

        $this->getJson('/api/admin/parametres')->assertForbidden();
    }

    #[Test]
    public function un_non_administrateur_ne_peut_pas_modifier_les_parametres(): void
    {
        $this->connecte($this->vendeur());

        $this->putJson('/api/admin/parametres', [
            'parametres' => ['nom_site' => 'Hack'],
        ])->assertForbidden();
    }
}
