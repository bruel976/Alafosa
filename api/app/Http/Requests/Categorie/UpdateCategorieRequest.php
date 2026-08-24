<?php

declare(strict_types=1);

namespace App\Http\Requests\Categorie;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCategorieRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $categorie = $this->route('categorie');
        $categorieId = is_object($categorie) ? $categorie->getKey() : $categorie;

        return [
            'nom' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('categories', 'nom')->ignore($categorieId),
            ],
            'description' => ['sometimes', 'nullable', 'string'],
        ];
    }
}
