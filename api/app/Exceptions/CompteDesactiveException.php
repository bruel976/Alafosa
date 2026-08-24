<?php

declare(strict_types=1);

namespace App\Exceptions;

use Symfony\Component\HttpFoundation\Response;

class CompteDesactiveException extends BusinessException
{
    protected string $translationKey = 'errors.compte_desactive';

    protected int $statusCode = Response::HTTP_FORBIDDEN;
}
