<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\StatutCommande;
use App\Models\Boutique;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

class StatistiquesService
{
    private const TOP_PRODUITS_LIMITE = 5;

    public function pourBoutique(Boutique $boutique): array
    {
        return [
            'boutique' => [
                'id' => $boutique->id,
                'nom_boutique' => $boutique->nom_boutique,
            ],
            'catalogue' => $this->statistiquesCatalogue($boutique),
            'ventes' => $this->statistiquesVentes($boutique),
            'commandes_par_statut' => $this->commandesParStatut($boutique),
            'meilleurs_produits' => $this->meilleursProduits($boutique),
        ];
    }

    private function statistiquesCatalogue(Boutique $boutique): array
    {
        $ligne = DB::table('produits')
            ->where('boutique_id', $boutique->id)
            ->selectRaw('count(*) as produits_total')
            ->selectRaw('sum(case when stock > 0 then 1 else 0 end) as produits_en_stock')
            ->selectRaw('sum(case when stock = 0 then 1 else 0 end) as produits_epuises')
            ->selectRaw('coalesce(sum(stock), 0) as stock_total')
            ->first();

        return [
            'produits_total' => (int) $ligne->produits_total,
            'produits_en_stock' => (int) $ligne->produits_en_stock,
            'produits_epuises' => (int) $ligne->produits_epuises,
            'stock_total' => (int) $ligne->stock_total,
        ];
    }

    private function statistiquesVentes(Boutique $boutique): array
    {
        $ligne = $this->lignesDeLaBoutique($boutique)
            ->where('commandes.statut', '!=', StatutCommande::Annulee->value)
            ->selectRaw('count(distinct commandes.id) as commandes_total')
            ->selectRaw('coalesce(sum(ligne_commandes.quantite), 0) as articles_vendus')
            ->selectRaw('coalesce(sum(ligne_commandes.quantite * ligne_commandes.prix_unitaire), 0) as chiffre_affaires')
            ->first();

        $commandesTotal = (int) $ligne->commandes_total;
        $chiffreAffaires = round((float) $ligne->chiffre_affaires, 2);

        return [
            'commandes_total' => $commandesTotal,
            'articles_vendus' => (int) $ligne->articles_vendus,
            'chiffre_affaires' => $chiffreAffaires,
            'panier_moyen' => $commandesTotal > 0 ? round($chiffreAffaires / $commandesTotal, 2) : 0.0,
            'devise' => 'MGA',
        ];
    }

    private function commandesParStatut(Boutique $boutique): array
    {
        $resultats = $this->lignesDeLaBoutique($boutique)
            ->select('commandes.statut')
            ->selectRaw('count(distinct commandes.id) as total')
            ->groupBy('commandes.statut')
            ->get();

        $parStatut = [];

        foreach ($resultats as $ligne) {
            $parStatut[(string) $ligne->statut] = (int) $ligne->total;
        }

        return $parStatut;
    }

    private function meilleursProduits(Boutique $boutique): array
    {
        $resultats = $this->lignesDeLaBoutique($boutique)
            ->where('commandes.statut', '!=', StatutCommande::Annulee->value)
            ->select('produits.id as produit_id', 'produits.nom as nom')
            ->selectRaw('coalesce(sum(ligne_commandes.quantite), 0) as quantite_vendue')
            ->selectRaw('coalesce(sum(ligne_commandes.quantite * ligne_commandes.prix_unitaire), 0) as chiffre_affaires')
            ->groupBy('produits.id', 'produits.nom')
            ->orderByDesc('quantite_vendue')
            ->limit(self::TOP_PRODUITS_LIMITE)
            ->get();

        return $resultats
            ->map(fn (object $ligne): array => [
                'produit_id' => (int) $ligne->produit_id,
                'nom' => (string) $ligne->nom,
                'quantite_vendue' => (int) $ligne->quantite_vendue,
                'chiffre_affaires' => round((float) $ligne->chiffre_affaires, 2),
            ])
            ->all();
    }

    private function lignesDeLaBoutique(Boutique $boutique): Builder
    {
        return DB::table('ligne_commandes')
            ->join('produits', 'produits.id', '=', 'ligne_commandes.produit_id')
            ->join('commandes', 'commandes.id', '=', 'ligne_commandes.commande_id')
            ->where('produits.boutique_id', $boutique->id);
    }
}
