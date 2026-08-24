<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UtilisateurResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nom' => $this->nom,
            'prenom' => $this->prenom,
            'email' => $this->email,
            'role' => $this->role->value,
            'adresse_livraison' => $this->adresse_livraison,
            'actif' => $this->actif,
            'date_inscription' => $this->date_inscription?->toIso8601String(),
            'boutique' => BoutiqueResource::make($this->whenLoaded('boutique')),
        ];
    }
}
