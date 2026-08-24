<?php

declare(strict_types=1);

namespace App\Http\Requests\Commande;

use App\Enums\StatutCommande;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStatutCommandeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'statut' => ['required', Rule::enum(StatutCommande::class)],
        ];
    }

    public function statutCible(): StatutCommande
    {
        return StatutCommande::from((string) $this->validated('statut'));
    }
}
