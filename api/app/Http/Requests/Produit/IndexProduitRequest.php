<?php

declare(strict_types=1);

namespace App\Http\Requests\Produit;

use Illuminate\Foundation\Http\FormRequest;

class IndexProduitRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:255'],
            'categorie_id' => ['nullable', 'integer', 'exists:categories,id'],
            'boutique_id' => ['nullable', 'integer', 'exists:boutiques,id'],
            'prix_min' => ['nullable', 'numeric', 'min:0'],
            'prix_max' => ['nullable', 'numeric', 'min:0', 'gte:prix_min'],
            'tri' => ['nullable', 'string', 'in:prix_asc,prix_desc,recent'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public function filtres(): array
    {
        $donnees = $this->validated();

        return [
            'q' => $donnees['q'] ?? null,
            'categorie_id' => isset($donnees['categorie_id']) ? (int) $donnees['categorie_id'] : null,
            'boutique_id' => isset($donnees['boutique_id']) ? (int) $donnees['boutique_id'] : null,
            'prix_min' => isset($donnees['prix_min']) ? (float) $donnees['prix_min'] : null,
            'prix_max' => isset($donnees['prix_max']) ? (float) $donnees['prix_max'] : null,
            'tri' => $donnees['tri'] ?? 'recent',
            'per_page' => isset($donnees['per_page']) ? (int) $donnees['per_page'] : 20,
        ];
    }
}
