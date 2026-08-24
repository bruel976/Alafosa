<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Parametre;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ParametreService
{
    private const CLES_AUTORISEES = [
        'nom_site',
        'devise_reference',
        'email_contact',
        'frais_livraison',
        'delai_livraison_jours',
        'inscriptions_ouvertes',
    ];

    public static function clesAutorisees(): array
    {
        return self::CLES_AUTORISEES;
    }

    public function tous(): array
    {
        $parametres = Parametre::query()
            ->whereIn('cle', self::CLES_AUTORISEES)
            ->pluck('valeur', 'cle')
            ->all();

        return $parametres;
    }

    public function mettreAJour(array $parametres, int $acteurId): array
    {
        DB::transaction(function () use ($parametres): void {
            foreach ($parametres as $cle => $valeur) {
                Parametre::query()->updateOrCreate(['cle' => $cle], ['valeur' => $valeur]);
            }
        });

        Log::info('Paramètres globaux mis à jour', [
            'acteur_id' => $acteurId,
            'cles' => array_keys($parametres),
        ]);

        return $this->tous();
    }
}
