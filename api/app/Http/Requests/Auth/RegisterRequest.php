<?php

declare(strict_types=1);

namespace App\Http\Requests\Auth;

use App\Enums\Role;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nom' => ['required', 'string', 'max:255'],
            'prenom' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:utilisateurs,email'],
            'mot_de_passe' => ['required', 'confirmed', Password::defaults()],
            'role' => ['required', 'string', Rule::in(Role::selfAssignableValues())],
            'adresse_livraison' => ['nullable', 'string', 'max:255'],
            'nom_boutique' => ['required_if:role,'.Role::Vendeur->value, 'string', 'max:255'],
            'description_boutique' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
