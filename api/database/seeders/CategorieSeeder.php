<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Categorie;
use Illuminate\Database\Seeder;

class CategorieSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            'Vannerie' => 'Paniers, corbeilles et objets tressés en raphia ou en jonc.',
            'Textiles' => 'Lamba, soie sauvage et tissages traditionnels des Hautes Terres.',
            'Broderie' => 'Nappes, vêtements et linge de maison brodés à la main.',
            'Épices' => 'Vanille, poivre sauvage, girofle et mélanges d\'épices.',
            'Objets en bois' => 'Sculptures, ustensiles et marqueterie en bois précieux.',
            'Bijoux' => 'Bijoux artisanaux en corne de zébu, argent et pierres locales.',
        ];

        foreach ($categories as $nom => $description) {
            Categorie::query()->updateOrCreate(['nom' => $nom], ['description' => $description]);
        }
    }
}
