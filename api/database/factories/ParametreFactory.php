<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Parametre;
use Illuminate\Database\Eloquent\Factories\Factory;

class ParametreFactory extends Factory
{
    protected $model = Parametre::class;

    public function definition(): array
    {
        return [
            'cle' => fake()->unique()->slug(2),
            'valeur' => fake()->word(),
        ];
    }
}
