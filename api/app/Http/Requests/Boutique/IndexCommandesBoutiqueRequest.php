<?php

declare(strict_types=1);

namespace App\Http\Requests\Boutique;

use App\Enums\StatutCommande;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexCommandesBoutiqueRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'statut' => ['nullable', Rule::enum(StatutCommande::class)],
            'q' => ['nullable', 'string', 'max:255'],
            'tri' => ['nullable', 'string', 'in:recent,ancien,montant_desc'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public function filtres(): array
    {
        $donnees = $this->validated();

        return [
            'statut' => isset($donnees['statut'])
                ? StatutCommande::from((string) $donnees['statut'])
                : null,
            'q' => isset($donnees['q']) ? trim((string) $donnees['q']) : null,
            'tri' => $donnees['tri'] ?? 'recent',
            'per_page' => isset($donnees['per_page']) ? (int) $donnees['per_page'] : 20,
        ];
    }
}
