<?php

declare(strict_types=1);

namespace App\Exceptions;

use Symfony\Component\HttpFoundation\Response;

class AccesRefuseException extends BusinessException
{
    protected string $translationKey = 'errors.acces_refuse';

    protected int $statusCode = Response::HTTP_FORBIDDEN;
}
