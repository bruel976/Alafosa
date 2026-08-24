<?php

declare(strict_types=1);

return [

    'frais_fixe' => (float) env('LIVRAISON_FRAIS_FIXE', 15000),

    'delai_jours' => (int) env('LIVRAISON_DELAI_JOURS', 10),

    'transporteur_defaut' => env('LIVRAISON_TRANSPORTEUR', 'Paositra Malagasy'),

];
