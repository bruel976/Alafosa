<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\StatutCommande;
use App\Enums\StatutLivraison;
use App\Models\Commande;
use App\Models\LigneCommande;
use App\Models\Livraison;
use App\Models\Produit;
use App\Models\Utilisateur;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CommandeSeeder extends Seeder
{
    public function run(): void
    {
        $client = Utilisateur::query()->where('email', 'client@artisanmada.mg')->first();

        if ($client === null || Commande::query()->exists()) {
            return;
        }

        $parBoutique = Produit::query()
            ->where('stock', '>', 5)
            ->orderBy('boutique_id')
            ->orderBy('id')
            ->get()
            ->groupBy('boutique_id');

        if ($parBoutique->count() < 2) {
            return;
        }

        [$boutiqueA, $boutiqueB] = $parBoutique->values()->all();

        $scenarios = [
            ['statut' => StatutCommande::Livree, 'jours' => 24, 'lignes' => [[$boutiqueA[0], 2], [$boutiqueA[1], 1]]],
            ['statut' => StatutCommande::Expediee, 'jours' => 9, 'lignes' => [[$boutiqueB[0], 1]]],
            ['statut' => StatutCommande::EnPreparation, 'jours' => 4, 'lignes' => [[$boutiqueA[2], 3], [$boutiqueB[1], 1]]],
            ['statut' => StatutCommande::Confirmee, 'jours' => 2, 'lignes' => [[$boutiqueB[2], 2]]],
            ['statut' => StatutCommande::EnAttente, 'jours' => 0, 'lignes' => [[$boutiqueA[0], 1]]],
            ['statut' => StatutCommande::Annulee, 'jours' => 14, 'lignes' => [[$boutiqueA[1], 4]]],
        ];

        $frais = (float) config('livraison.frais_fixe');
        $delai = (int) config('livraison.delai_jours');

        DB::transaction(function () use ($scenarios, $client, $frais, $delai): void {
            foreach ($scenarios as $scenario) {
                $sousTotal = 0.0;

                foreach ($scenario['lignes'] as [$produit, $quantite]) {
                    $sousTotal += (float) $produit->prix * $quantite;
                }

                $datee = now()->subDays($scenario['jours']);

                $commande = Commande::query()->create([
                    'date_commande' => $datee,
                    'statut' => $scenario['statut'],
                    'adresse_livraison' => $client->adresse_livraison ?? '12 rue des Lilas, 33000 Bordeaux',
                    'montant_total' => round($sousTotal + $frais, 2),
                    'frais_livraison' => $frais,
                    'client_id' => $client->id,
                ]);

                foreach ($scenario['lignes'] as [$produit, $quantite]) {
                    LigneCommande::query()->create([
                        'quantite' => $quantite,
                        'prix_unitaire' => $produit->prix,
                        'commande_id' => $commande->id,
                        'produit_id' => $produit->id,
                    ]);

                    if ($scenario['statut'] !== StatutCommande::Annulee) {
                        $produit->decrement('stock', $quantite);
                    }
                }

                Livraison::query()->create([
                    'transporteur' => (string) config('livraison.transporteur_defaut'),
                    'date_envoi' => in_array($scenario['statut'], [StatutCommande::Expediee, StatutCommande::Livree], true)
                        ? $datee->copy()->addDay()
                        : null,
                    'date_livraison_estimee' => $datee->copy()->addDays($delai)->toDateString(),
                    'statut_livraison' => match ($scenario['statut']) {
                        StatutCommande::Livree => StatutLivraison::Livree,
                        StatutCommande::Expediee => StatutLivraison::Expediee,
                        StatutCommande::Annulee => StatutLivraison::Echec,
                        default => StatutLivraison::EnPreparation,
                    },
                    'commande_id' => $commande->id,
                ]);
            }
        });
    }
}
