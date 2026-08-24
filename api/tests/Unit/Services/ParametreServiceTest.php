<?php

declare(strict_types=1);

namespace Tests\Unit\Services;

use App\Models\Parametre;
use App\Services\ParametreService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class ParametreServiceTest extends TestCase
{
    use RefreshDatabase;

    private ParametreService $parametreService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->parametreService = $this->app->make(ParametreService::class);
    }

    #[Test]
    public function cles_autorisees_couvre_les_cles_du_seeder(): void
    {
        $attendu = [
            'nom_site',
            'devise_reference',
            'email_contact',
            'frais_livraison',
            'delai_livraison_jours',
            'inscriptions_ouvertes',
        ];

        $this->assertSame($attendu, ParametreService::clesAutorisees());
    }

    #[Test]
    public function tous_ne_retourne_que_les_cles_autorisees(): void
    {
        Parametre::factory()->create(['cle' => 'nom_site', 'valeur' => 'ArtisanMada']);
        Parametre::factory()->create(['cle' => 'cle_non_autorisee', 'valeur' => 'ignore-moi']);

        $resultat = $this->parametreService->tous();

        $this->assertSame('ArtisanMada', $resultat['nom_site']);
        $this->assertArrayNotHasKey('cle_non_autorisee', $resultat);
    }

    #[Test]
    public function mettre_a_jour_persiste_les_valeurs_en_base(): void
    {
        Parametre::factory()->create(['cle' => 'nom_site', 'valeur' => 'ArtisanMada']);

        $resultat = $this->parametreService->mettreAJour(['nom_site' => 'Alafosa'], 1);

        $this->assertSame('Alafosa', $resultat['nom_site']);
        $this->assertDatabaseHas('parametres', ['cle' => 'nom_site', 'valeur' => 'Alafosa']);
    }

    #[Test]
    public function mettre_a_jour_cree_la_cle_si_elle_n_existe_pas_encore(): void
    {
        $this->parametreService->mettreAJour(['frais_livraison' => '15000'], 1);

        $this->assertDatabaseHas('parametres', ['cle' => 'frais_livraison', 'valeur' => '15000']);
    }
}
