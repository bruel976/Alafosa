<?php

declare(strict_types=1);

namespace App\Http\Requests\Boutique;

use Illuminate\Foundation\Http\FormRequest;

class ShowBoutiqueRequest extends FormRequest
{
    private const PER_PAGE_DEFAUT = 20;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public function perPage(): int
    {
        $donnees = $this->validated();

        return isset($donnees['per_page']) ? (int) $donnees['per_page'] : self::PER_PAGE_DEFAUT;
    }
}
