<?php

declare(strict_types=1);

namespace App\Http\Requests\Commande;

use Illuminate\Foundation\Http\FormRequest;

class EstimationCommandeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'lignes' => ['required', 'array', 'min:1', 'max:50'],
            'lignes.*.produit_id' => ['required', 'integer', 'distinct', 'exists:produits,id'],
            'lignes.*.quantite' => ['required', 'integer', 'min:1', 'max:1000'],
            'adresse_livraison' => ['nullable', 'string', 'max:255'],
        ];
    }
}
