<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CommandeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'date_commande' => $this->date_commande?->toIso8601String(),
            'statut' => $this->statut->value,
            'transitions_autorisees' => array_map(
                static fn ($statut): string => $statut->value,
                $this->statut->allowedTransitions(),
            ),
            'adresse_livraison' => $this->adresse_livraison,
            'montant_total' => (float) $this->montant_total,
            'frais_livraison' => (float) $this->frais_livraison,
            'devise' => 'MGA',
            'lignes' => LigneCommandeResource::collection($this->whenLoaded('lignes')),
            'lignes_count' => $this->whenCounted('lignes'),
            'livraison' => LivraisonResource::make($this->whenLoaded('livraison')),
            'client' => $this->whenLoaded('client', fn (): array => [
                'id' => $this->client->id,
                'nom' => $this->client->nom,
                'prenom' => $this->client->prenom,
            ]),
        ];
    }
}
