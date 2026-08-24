<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProduitResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nom' => $this->nom,
            'description' => $this->description,
            'prix' => (float) $this->prix,
            'devise' => 'MGA',
            'stock' => $this->stock,
            'disponible' => $this->stock > 0,
            'photos' => $this->photos ?? [],
            'date_ajout' => $this->date_ajout?->toIso8601String(),
            'categorie' => CategorieResource::make($this->whenLoaded('categorie')),
            'boutique' => BoutiqueResource::make($this->whenLoaded('boutique')),
        ];
    }
}
