<?php

declare(strict_types=1);

namespace App\Exceptions;

use Symfony\Component\HttpFoundation\Response;

class CategorieUtiliseeException extends BusinessException
{
    protected string $translationKey = 'messages.categorie_utilisee';

    protected int $statusCode = Response::HTTP_CONFLICT;
}
