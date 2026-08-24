<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Role;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Utilisateur extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $table = 'utilisateurs';

    protected $fillable = [
        'nom',
        'prenom',
        'email',
        'mot_de_passe',
        'role',
        'adresse_livraison',
        'actif',
        'date_inscription',
    ];

    protected $hidden = [
        'mot_de_passe',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'mot_de_passe' => 'hashed',
            'role' => Role::class,
            'actif' => 'boolean',
            'date_inscription' => 'datetime',
        ];
    }

    public function getAuthPassword(): string
    {
        return $this->mot_de_passe;
    }

    public function getAuthPasswordName(): string
    {
        return 'mot_de_passe';
    }

    public function boutique(): HasOne
    {
        return $this->hasOne(Boutique::class, 'vendeur_id');
    }

    public function commandes(): HasMany
    {
        return $this->hasMany(Commande::class, 'client_id');
    }

    public function hasRole(Role $role): bool
    {
        return $this->role === $role;
    }

    public function isClient(): bool
    {
        return $this->hasRole(Role::Client);
    }

    public function isVendeur(): bool
    {
        return $this->hasRole(Role::Vendeur);
    }

    public function isAdministrateur(): bool
    {
        return $this->hasRole(Role::Administrateur);
    }
}
