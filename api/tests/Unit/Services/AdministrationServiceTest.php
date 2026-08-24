<?php

declare(strict_types=1);

namespace Tests\Unit\Services;

use App\Enums\Role;
use App\Models\Utilisateur;
use App\Services\AdministrationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AdministrationServiceTest extends TestCase
{
    use RefreshDatabase;

    private AdministrationService $administrationService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->administrationService = $this->app->make(AdministrationService::class);
    }

    private function filtresParDefaut(array $override = []): array
    {
        return array_merge([
            'role' => null,
            'actif' => null,
            'q' => null,
            'tri' => 'recent',
            'per_page' => 20,
        ], $override);
    }

    #[Test]
    public function lister_filtre_par_role(): void
    {
        Utilisateur::factory()->count(2)->client()->create();
        Utilisateur::factory()->count(3)->vendeur()->create();

        $resultat = $this->administrationService->lister($this->filtresParDefaut(['role' => Role::Vendeur->value]));

        $this->assertSame(3, $resultat->total());
        $this->assertTrue(collect($resultat->items())->every(fn (Utilisateur $u): bool => $u->role === Role::Vendeur));
    }

    #[Test]
    public function lister_filtre_par_statut_actif(): void
    {
        Utilisateur::factory()->count(2)->client()->create(['actif' => true]);
        Utilisateur::factory()->count(1)->client()->inactif()->create();

        $resultat = $this->administrationService->lister($this->filtresParDefaut(['actif' => false]));

        $this->assertSame(1, $resultat->total());
    }

    #[Test]
    public function lister_filtre_par_mot_cle(): void
    {
        Utilisateur::factory()->client()->create(['nom' => 'Razafindrakoto']);
        Utilisateur::factory()->client()->create(['nom' => 'Andria']);

        $resultat = $this->administrationService->lister($this->filtresParDefaut(['q' => 'Razafindrakoto']));

        $this->assertSame(1, $resultat->total());
    }

    #[Test]
    public function lister_charge_la_boutique_en_eager_loading(): void
    {
        $this->vendeurAvecBoutique();

        $resultat = $this->administrationService->lister($this->filtresParDefaut());

        $premier = collect($resultat->items())->first();
        $this->assertTrue($premier->relationLoaded('boutique'));
    }

    #[Test]
    public function mettre_a_jour_change_le_role(): void
    {
        $acteur = $this->administrateur();
        $cible = $this->client();

        $resultat = $this->administrationService->mettreAJour($cible, ['role' => Role::Vendeur->value], $acteur);

        $this->assertSame(Role::Vendeur, $resultat->role);
        $this->assertDatabaseHas('utilisateurs', ['id' => $cible->id, 'role' => 'vendeur']);
    }

    #[Test]
    public function mettre_a_jour_desactive_et_supprime_les_tokens(): void
    {
        $acteur = $this->administrateur();
        $cible = $this->client();
        $cible->createToken('api');

        $this->administrationService->mettreAJour($cible, ['actif' => false], $acteur);

        $this->assertFalse($cible->fresh()->actif);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    #[Test]
    public function mettre_a_jour_ne_supprime_pas_les_tokens_si_le_compte_reste_actif(): void
    {
        $acteur = $this->administrateur();
        $cible = $this->client();
        $cible->createToken('api');

        $this->administrationService->mettreAJour($cible, ['role' => Role::Vendeur->value], $acteur);

        $this->assertDatabaseCount('personal_access_tokens', 1);
    }

    #[Test]
    public function mettre_a_jour_conserve_la_boutique_lors_du_passage_de_vendeur_a_client(): void
    {
        $acteur = $this->administrateur();
        [$vendeur, $boutique] = $this->vendeurAvecBoutique();

        $this->administrationService->mettreAJour($vendeur, ['role' => Role::Client->value], $acteur);

        $this->assertDatabaseHas('boutiques', ['id' => $boutique->id, 'vendeur_id' => $vendeur->id]);
    }
}
