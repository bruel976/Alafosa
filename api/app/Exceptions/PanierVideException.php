<?php

declare(strict_types=1);

namespace App\Exceptions;

use Symfony\Component\HttpFoundation\Response;

class PanierVideException extends BusinessException
{
    protected string $translationKey = 'errors.panier_vide';

    protected int $statusCode = Response::HTTP_UNPROCESSABLE_ENTITY;
}
