<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\Role;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexUtilisateurRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'role' => ['nullable', Rule::enum(Role::class)],
            'actif' => ['nullable', 'boolean'],
            'q' => ['nullable', 'string', 'max:255'],
            'tri' => ['nullable', 'string', 'in:recent,nom'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public function filtres(): array
    {
        $donnees = $this->validated();

        return [
            'role' => $donnees['role'] ?? null,
            'actif' => array_key_exists('actif', $donnees) ? (bool) $donnees['actif'] : null,
            'q' => $donnees['q'] ?? null,
            'tri' => $donnees['tri'] ?? 'recent',
            'per_page' => isset($donnees['per_page']) ? (int) $donnees['per_page'] : 20,
        ];
    }
}
