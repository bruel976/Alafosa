<?php

declare(strict_types=1);

namespace App\Enums;

enum StatutLivraison: string
{
    case EnPreparation = 'en_preparation';
    case Expediee = 'expediee';
    case EnTransit = 'en_transit';
    case Livree = 'livree';
    case Echec = 'echec';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
