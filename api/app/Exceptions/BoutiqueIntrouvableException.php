<?php

declare(strict_types=1);

namespace App\Exceptions;

use Symfony\Component\HttpFoundation\Response;

class BoutiqueIntrouvableException extends BusinessException
{
    protected string $translationKey = 'errors.boutique_introuvable';

    protected int $statusCode = Response::HTTP_NOT_FOUND;
}
