<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Enums\StatutCommande;
use App\Models\Boutique;
use App\Models\Commande;
use App\Models\LigneCommande;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Collection;
use LogicException;

class CommandeVendeurResource extends JsonResource
{
    protected ?Boutique $boutique = null;

    public static function pourBoutique(Boutique $boutique, Commande $commande): self
    {
        $resource = new self($commande);
        $resource->boutique = $boutique;

        return $resource;
    }

    public static function collectionPourBoutique(Boutique $boutique, mixed $ressource): AnonymousResourceCollection
    {
        $collection = self::collection($ressource);

        $collection->collection->each(static function (self $resource) use ($boutique): void {
            $resource->boutique = $boutique;
        });

        return $collection;
    }

    public function toArray(Request $request): array
    {
        $lignes = $this->lignesDeLaBoutique();

        return [
            'id' => $this->id,
            'date_commande' => $this->date_commande?->toIso8601String(),
            'statut' => $this->statut->value,
            'transitions_autorisees' => array_map(
                static fn (StatutCommande $statut): string => $statut->value,
                $this->statut->allowedTransitions(),
            ),
            'adresse_livraison' => $this->adresse_livraison,
            'client' => $this->whenLoaded('client', fn (): array => [
                'id' => $this->client->id,
                'nom' => $this->client->nom,
                'prenom' => $this->client->prenom,
            ]),
            'lignes' => LigneCommandeResource::collection($lignes),
            'lignes_count' => $lignes->count(),
            'articles_boutique' => (int) $lignes->sum('quantite'),
            'montant_boutique' => round(
                (float) $lignes->sum(
                    static fn (LigneCommande $ligne): float => (float) $ligne->prix_unitaire * $ligne->quantite,
                ),
                2,
            ),
            'devise' => 'MGA',
            'livraison' => LivraisonResource::make($this->whenLoaded('livraison')),
        ];
    }

    private function lignesDeLaBoutique(): Collection
    {
        if (! $this->resource->relationLoaded('lignes')) {
            return new Collection;
        }

        if ($this->boutique === null) {
            throw new LogicException(
                'CommandeVendeurResource exige une boutique : utilisez pourBoutique() ou collectionPourBoutique().',
            );
        }

        $boutiqueId = $this->boutique->id;

        return $this->resource->lignes
            ->filter(static function (LigneCommande $ligne) use ($boutiqueId): bool {
                if (! $ligne->relationLoaded('produit')) {
                    return true;
                }

                return $ligne->produit?->boutique_id === $boutiqueId;
            })
            ->values();
    }
}
