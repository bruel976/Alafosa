<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LigneCommandeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'quantite' => $this->quantite,
            'prix_unitaire' => (float) $this->prix_unitaire,
            'sous_total' => round((float) $this->prix_unitaire * $this->quantite, 2),
            'produit' => ProduitResource::make($this->whenLoaded('produit')),
        ];
    }
}
