<?php

declare(strict_types=1);

namespace App\Http\Requests\Produit;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProduitRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nom' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'prix' => ['sometimes', 'required', 'numeric', 'min:0', 'decimal:0,2'],
            'stock' => ['sometimes', 'required', 'integer', 'min:0'],
            'categorie_id' => ['sometimes', 'required', 'integer', 'exists:categories,id'],
            'photos' => ['sometimes', 'nullable', 'array', 'max:10'],
            'photos.*' => ['string', 'max:255'],
        ];
    }
}
