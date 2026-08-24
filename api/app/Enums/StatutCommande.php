<?php

declare(strict_types=1);

namespace App\Enums;

enum StatutCommande: string
{
    case EnAttente = 'en_attente';
    case Confirmee = 'confirmee';
    case EnPreparation = 'en_preparation';
    case Expediee = 'expediee';
    case Livree = 'livree';
    case Annulee = 'annulee';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    public function allowedTransitions(): array
    {
        return match ($this) {
            self::EnAttente => [self::Confirmee, self::Annulee],
            self::Confirmee => [self::EnPreparation, self::Annulee],
            self::EnPreparation => [self::Expediee, self::Annulee],
            self::Expediee => [self::Livree],
            self::Livree, self::Annulee => [],
        };
    }

    public function canTransitionTo(self $target): bool
    {
        return in_array($target, $this->allowedTransitions(), true);
    }

    public function isFinal(): bool
    {
        return in_array($this, [self::Livree, self::Annulee], true);
    }
}
