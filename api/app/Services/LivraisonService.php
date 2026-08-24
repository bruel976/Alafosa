<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\StatutLivraison;
use App\Models\Commande;
use App\Models\Livraison;
use Illuminate\Support\Carbon;

class LivraisonService
{
    public function fraisLivraison(): float
    {
        return round((float) config('livraison.frais_fixe'), 2);
    }

    public function delaiJours(): int
    {
        return (int) config('livraison.delai_jours');
    }

    public function transporteurDefaut(): string
    {
        return (string) config('livraison.transporteur_defaut');
    }

    public function dateLivraisonEstimee(): Carbon
    {
        return Carbon::today()->addDays($this->delaiJours());
    }

    public function resume(): array
    {
        return [
            'frais_livraison' => $this->fraisLivraison(),
            'delai_livraison_jours' => $this->delaiJours(),
            'date_livraison_estimee' => $this->dateLivraisonEstimee()->toDateString(),
        ];
    }

    public function creerPourCommande(Commande $commande): Livraison
    {
        return Livraison::create([
            'transporteur' => $this->transporteurDefaut(),
            'date_envoi' => null,
            'date_livraison_estimee' => $this->dateLivraisonEstimee(),
            'statut_livraison' => StatutLivraison::EnPreparation,
            'commande_id' => $commande->id,
        ]);
    }

    public function marquerExpediee(Livraison $livraison): Livraison
    {
        $livraison->update([
            'statut_livraison' => StatutLivraison::Expediee,
            'date_envoi' => Carbon::now(),
        ]);

        return $livraison;
    }

    public function marquerLivree(Livraison $livraison): Livraison
    {
        $livraison->update(['statut_livraison' => StatutLivraison::Livree]);

        return $livraison;
    }

    public function marquerEchec(Livraison $livraison): Livraison
    {
        $livraison->update(['statut_livraison' => StatutLivraison::Echec]);

        return $livraison;
    }
}
