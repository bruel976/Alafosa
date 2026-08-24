<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\StatutLivraison;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Livraison extends Model
{
    use HasFactory;

    protected $table = 'livraisons';

    protected $fillable = [
        'transporteur',
        'date_envoi',
        'date_livraison_estimee',
        'statut_livraison',
        'commande_id',
    ];

    protected function casts(): array
    {
        return [
            'statut_livraison' => StatutLivraison::class,
            'date_envoi' => 'datetime',
            'date_livraison_estimee' => 'date',
        ];
    }

    public function commande(): BelongsTo
    {
        return $this->belongsTo(Commande::class, 'commande_id');
    }
}
