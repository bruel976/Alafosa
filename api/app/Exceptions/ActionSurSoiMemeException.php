<?php

declare(strict_types=1);

namespace App\Exceptions;

use Symfony\Component\HttpFoundation\Response;

class ActionSurSoiMemeException extends BusinessException
{
    protected string $translationKey = 'administration.action_sur_soi_meme';

    protected int $statusCode = Response::HTTP_CONFLICT;
}
