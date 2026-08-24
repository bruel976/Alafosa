<?php

declare(strict_types=1);

namespace Tests\Unit\Services;

use App\Enums\StatutLivraison;
use App\Models\Commande;
use App\Models\Livraison;
use App\Services\LivraisonService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class LivraisonServiceTest extends TestCase
{
    use RefreshDatabase;

    private LivraisonService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->service = new LivraisonService;
    }

    #[Test]
    public function les_frais_viennent_de_la_configuration(): void
    {
        config(['livraison.frais_fixe' => 15000]);
        $this->assertSame(15000.0, $this->service->fraisLivraison());

        config(['livraison.frais_fixe' => 22500.456]);
        $this->assertSame(22500.46, $this->service->fraisLivraison());
    }

    #[Test]
    public function le_delai_vient_de_la_configuration(): void
    {
        config(['livraison.delai_jours' => 10]);
        $this->assertSame(10, $this->service->delaiJours());

        config(['livraison.delai_jours' => 3]);
        $this->assertSame(3, $this->service->delaiJours());
    }

    #[Test]
    public function la_date_estimee_ajoute_le_delai_a_aujourd_hui(): void
    {
        Carbon::setTestNow('2026-08-23 18:45:00');
        config(['livraison.delai_jours' => 10]);

        $this->assertSame('2026-09-02', $this->service->dateLivraisonEstimee()->toDateString());

        config(['livraison.delai_jours' => 0]);
        $this->assertSame('2026-08-23', $this->service->dateLivraisonEstimee()->toDateString());
    }

    #[Test]
    public function le_resume_expose_frais_delai_et_date(): void
    {
        Carbon::setTestNow('2026-08-23 08:00:00');
        config(['livraison.frais_fixe' => 15000, 'livraison.delai_jours' => 10]);

        $this->assertSame([
            'frais_livraison' => 15000.0,
            'delai_livraison_jours' => 10,
            'date_livraison_estimee' => '2026-09-02',
        ], $this->service->resume());
    }

    #[Test]
    public function la_livraison_creee_utilise_le_transporteur_par_defaut(): void
    {
        Carbon::setTestNow('2026-08-23 08:00:00');
        config([
            'livraison.delai_jours' => 10,
            'livraison.transporteur_defaut' => 'Paositra Malagasy',
        ]);

        $commande = Commande::factory()->create();

        $livraison = $this->service->creerPourCommande($commande);

        $this->assertSame('Paositra Malagasy', $livraison->transporteur);
        $this->assertSame(StatutLivraison::EnPreparation, $livraison->statut_livraison);
        $this->assertSame('2026-09-02', $livraison->date_livraison_estimee?->toDateString());
        $this->assertNull($livraison->date_envoi);
        $this->assertSame($commande->id, $livraison->commande_id);
    }

    #[Test]
    public function marquer_expediee_horodate_l_envoi(): void
    {
        Carbon::setTestNow('2026-08-25 14:30:00');

        $livraison = Livraison::factory()->create([
            'statut_livraison' => StatutLivraison::EnPreparation,
            'date_envoi' => null,
        ]);

        $this->service->marquerExpediee($livraison);

        $this->assertSame(StatutLivraison::Expediee, $livraison->refresh()->statut_livraison);
        $this->assertSame('2026-08-25 14:30:00', $livraison->date_envoi?->format('Y-m-d H:i:s'));
    }

    #[Test]
    public function marquer_livree_puis_echec_change_le_statut(): void
    {
        $livraison = Livraison::factory()->create([
            'statut_livraison' => StatutLivraison::Expediee,
        ]);

        $this->service->marquerLivree($livraison);
        $this->assertSame(StatutLivraison::Livree, $livraison->refresh()->statut_livraison);

        $this->service->marquerEchec($livraison);
        $this->assertSame(StatutLivraison::Echec, $livraison->refresh()->statut_livraison);
    }
}
