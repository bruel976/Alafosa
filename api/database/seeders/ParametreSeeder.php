<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Parametre;
use Illuminate\Database\Seeder;

class ParametreSeeder extends Seeder
{
    public function run(): void
    {
        $defauts = [
            'nom_site' => 'ArtisanMada',
            'devise_reference' => 'MGA',
            'email_contact' => 'contact@artisanmada.mg',
            'frais_livraison' => (string) config('livraison.frais_fixe'),
            'delai_livraison_jours' => (string) config('livraison.delai_jours'),
            'inscriptions_ouvertes' => '1',
        ];

        foreach ($defauts as $cle => $valeur) {
            Parametre::query()->updateOrCreate(['cle' => $cle], ['valeur' => $valeur]);
        }
    }
}
