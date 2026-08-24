<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LivraisonResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'transporteur' => $this->transporteur,
            'date_envoi' => $this->date_envoi?->toIso8601String(),
            'date_livraison_estimee' => $this->date_livraison_estimee?->toDateString(),
            'statut_livraison' => $this->statut_livraison->value,
        ];
    }
}
