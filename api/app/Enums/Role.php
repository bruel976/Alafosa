<?php

declare(strict_types=1);

namespace App\Enums;

enum Role: string
{
    case Client = 'client';
    case Vendeur = 'vendeur';
    case Administrateur = 'administrateur';

    public static function selfAssignableValues(): array
    {
        return [self::Client->value, self::Vendeur->value];
    }

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
