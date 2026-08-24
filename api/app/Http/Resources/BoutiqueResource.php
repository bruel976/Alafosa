<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BoutiqueResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nom_boutique' => $this->nom_boutique,
            'description' => $this->description,
            'date_creation' => $this->date_creation?->toIso8601String(),
            'vendeur' => $this->whenLoaded('vendeur', fn (): array => [
                'id' => $this->vendeur->id,
                'nom' => $this->vendeur->nom,
                'prenom' => $this->vendeur->prenom,
            ]),
            'produits' => ProduitResource::collection($this->whenLoaded('produits')),
            'produits_count' => $this->whenCounted('produits'),
        ];
    }
}
