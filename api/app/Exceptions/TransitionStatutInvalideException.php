<?php

declare(strict_types=1);

namespace App\Exceptions;

use App\Enums\StatutCommande;
use Symfony\Component\HttpFoundation\Response;

class TransitionStatutInvalideException extends BusinessException
{
    protected string $translationKey = 'errors.transition_statut_invalide';

    protected int $statusCode = Response::HTTP_UNPROCESSABLE_ENTITY;

    public function __construct(StatutCommande $actuel, StatutCommande $cible)
    {
        $this->translationReplacements = [
            'actuel' => $actuel->value,
            'cible' => $cible->value,
        ];

        $this->context = [
            'statut_actuel' => $actuel->value,
            'statut_cible' => $cible->value,
            'transitions_autorisees' => array_map(
                static fn (StatutCommande $statut): string => $statut->value,
                $actuel->allowedTransitions(),
            ),
        ];

        parent::__construct(sprintf('Cannot move order from %s to %s.', $actuel->value, $cible->value));
    }
}
