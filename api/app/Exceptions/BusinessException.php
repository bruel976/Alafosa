<?php

declare(strict_types=1);

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

abstract class BusinessException extends Exception
{
    protected string $translationKey = 'errors.generic';

    protected array $translationReplacements = [];

    protected int $statusCode = Response::HTTP_BAD_REQUEST;

    protected array $context = [];

    public function statusCode(): int
    {
        return $this->statusCode;
    }

    public function context(): array
    {
        return $this->context;
    }

    public function errorCode(): string
    {
        return class_basename(static::class);
    }

    public function render(): JsonResponse
    {
        $payload = [
            'message' => __($this->translationKey, $this->translationReplacements),
            'code' => $this->errorCode(),
        ];

        if ($this->context !== []) {
            $payload['contexte'] = $this->context;
        }

        return response()->json($payload, $this->statusCode);
    }
}
