<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Services\ParametreService;
use Illuminate\Contracts\Validation\Validator as ValidatorContract;
use Illuminate\Foundation\Http\FormRequest;

class UpdateParametresRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'parametres' => ['required', 'array', 'min:1'],
            'parametres.*' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function withValidator(ValidatorContract $validator): void
    {
        $validator->after(function (ValidatorContract $validator): void {
            $parametres = $this->input('parametres');

            if (! is_array($parametres)) {
                return;
            }

            $clesAutorisees = ParametreService::clesAutorisees();

            foreach ($parametres as $cle => $valeur) {
                $cle = (string) $cle;

                if (! in_array($cle, $clesAutorisees, true)) {
                    $validator->errors()->add(
                        "parametres.{$cle}",
                        __('validation.in', ['attribute' => $cle]),
                    );

                    continue;
                }

                $this->validerFormat($validator, $cle, $valeur);
            }
        });
    }

    private function validerFormat(ValidatorContract $validator, string $cle, mixed $valeur): void
    {
        if ($valeur === null) {
            return;
        }

        match ($cle) {
            'email_contact' => filter_var($valeur, FILTER_VALIDATE_EMAIL) === false
                ? $validator->errors()->add("parametres.{$cle}", __('validation.email', ['attribute' => $cle]))
                : null,
            'frais_livraison', 'delai_livraison_jours' => ! is_numeric($valeur) || (float) $valeur < 0
                ? $validator->errors()->add("parametres.{$cle}", __('validation.gte.numeric', ['attribute' => $cle, 'value' => 0]))
                : null,
            'inscriptions_ouvertes' => ! in_array($valeur, ['0', '1', 0, 1], true)
                ? $validator->errors()->add("parametres.{$cle}", __('validation.boolean', ['attribute' => $cle]))
                : null,
            default => null,
        };
    }
}
