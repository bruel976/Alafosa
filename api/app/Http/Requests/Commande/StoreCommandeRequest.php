<?php

declare(strict_types=1);

namespace App\Http\Requests\Commande;

use App\Models\Utilisateur;
use Illuminate\Foundation\Http\FormRequest;

class StoreCommandeRequest extends FormRequest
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
            'adresse_livraison' => ['required', 'string', 'max:255'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if (filled($this->input('adresse_livraison'))) {
            return;
        }

        $utilisateur = $this->user();

        if ($utilisateur instanceof Utilisateur && filled($utilisateur->adresse_livraison)) {
            $this->merge(['adresse_livraison' => $utilisateur->adresse_livraison]);
        }
    }
}
